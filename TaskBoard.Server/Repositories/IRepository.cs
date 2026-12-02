using TaskBoard.Server.Models;

namespace TaskBoard.Server.Repositories;

public interface IRepository<T> where T : class, IEntity
{
    IReadOnlyList<T> GetAll();
    T? GetById(int id);
    /// <summary>新增並在鎖內指派遞增 Id，回傳含 Id 的實體。</summary>
    T Add(T entity);
    /// <summary>以 Id 取代；找不到回傳 false。</summary>
    bool Update(T entity);
    bool Delete(int id);
    IReadOnlyList<T> Find(Func<T, bool> predicate);
}
