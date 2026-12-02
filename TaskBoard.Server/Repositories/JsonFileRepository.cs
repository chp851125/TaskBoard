using System.Collections.Concurrent;
using System.Text.Json;
using TaskBoard.Server.Infrastructure;
using TaskBoard.Server.Models;

namespace TaskBoard.Server.Repositories;

public class JsonFileRepository<T> : IRepository<T> where T : class, IEntity
{
    // 每個 JSON 檔一把鎖（以完整路徑為 key，即使有多個 repository 實例也共用）。
    private static readonly ConcurrentDictionary<string, SemaphoreSlim> Locks =
        new(StringComparer.OrdinalIgnoreCase);

    private readonly string _path;
    private readonly SemaphoreSlim _lock;

    public JsonFileRepository(IHostEnvironment env)
    {
        var fileName = FileNameFor();
        var appData = Path.Combine(env.ContentRootPath, "App_Data");
        Directory.CreateDirectory(appData);
        _path = Path.GetFullPath(Path.Combine(appData, fileName));
        _lock = Locks.GetOrAdd(_path, _ => new SemaphoreSlim(1, 1));

        _lock.Wait();
        try
        {
            if (!File.Exists(_path))
            {
                var seed = Path.Combine(env.ContentRootPath, "SeedData", fileName);
                if (File.Exists(seed)) File.Copy(seed, _path);
                else File.WriteAllText(_path, "[]");
            }
        }
        finally { _lock.Release(); }
    }

    /// <summary>例：Card → cards.json、BoardColumn → boardColumns.json。</summary>
    public static string FileNameFor()
    {
        var name = typeof(T).Name;
        return char.ToLowerInvariant(name[0]) + name[1..] + "s.json";
    }

    /// <summary>以指定內容整檔覆蓋 App_Data（持有同一把鎖）。僅供 Dev reset 使用。</summary>
    public static void OverwriteAppData(string contentRootPath, IEnumerable<T> items)
    {
        var path = Path.GetFullPath(Path.Combine(contentRootPath, "App_Data", FileNameFor()));
        var sem = Locks.GetOrAdd(path, _ => new SemaphoreSlim(1, 1));
        sem.Wait();
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            var tmp = path + ".tmp";
            File.WriteAllText(tmp, JsonSerializer.Serialize(items.ToList(), JsonDefaults.Options));
            File.Move(tmp, path, overwrite: true);
        }
        finally { sem.Release(); }
    }

    public IReadOnlyList<T> GetAll() => WithLock(Load);

    public T? GetById(int id) => WithLock(() => Load().FirstOrDefault(e => e.Id == id));

    public T Add(T entity) => WithLock(() =>
    {
        var items = Load();
        entity.Id = items.Count == 0 ? 1 : items.Max(e => e.Id) + 1;
        items.Add(entity);
        Save(items);
        return entity;
    });

    public bool Update(T entity) => WithLock(() =>
    {
        var items = Load();
        var index = items.FindIndex(e => e.Id == entity.Id);
        if (index < 0) return false;
        items[index] = entity;
        Save(items);
        return true;
    });

    public bool Delete(int id) => WithLock(() =>
    {
        var items = Load();
        if (items.RemoveAll(e => e.Id == id) == 0) return false;
        Save(items);
        return true;
    });

    public IReadOnlyList<T> Find(Func<T, bool> predicate) => WithLock(() => Load().Where(predicate).ToList());

    private TResult WithLock<TResult>(Func<TResult> action)
    {
        _lock.Wait();
        try { return action(); }
        finally { _lock.Release(); }
    }

    private List<T> Load()
    {
        var json = File.ReadAllText(_path);
        return JsonSerializer.Deserialize<List<T>>(json, JsonDefaults.Options) ?? [];
    }

    private void Save(List<T> items)
    {
        var tmp = _path + ".tmp";
        File.WriteAllText(tmp, JsonSerializer.Serialize(items, JsonDefaults.Options));
        File.Move(tmp, _path, overwrite: true);
    }
}
