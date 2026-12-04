using System.Text.Json;
using TaskBoard.Server.Infrastructure;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Dev;

/// <summary>重新產生 SeedData/*.json 並覆蓋 App_Data（僅 Development 註冊）。</summary>
public class DevDataService(IHostEnvironment env)
{
    public SeedVerifyReport Reset()
    {
        var set = SeedGenerator.Generate();
        var report = SeedVerifier.Verify(set);
        if (!report.Passed) return report; // 驗證失敗不寫檔，避免污染現有資料。

        var seedDir = Path.Combine(env.ContentRootPath, "SeedData");
        Directory.CreateDirectory(seedDir);
        WriteSeed(seedDir, set.Users);
        WriteSeed(seedDir, set.Boards);
        WriteSeed(seedDir, set.BoardMembers);
        WriteSeed(seedDir, set.BoardColumns);
        WriteSeed(seedDir, set.Cards);
        WriteSeed(seedDir, set.Labels);
        WriteSeed(seedDir, set.Milestones);
        WriteSeed(seedDir, set.Comments);
        WriteSeed(seedDir, set.ActivityLogs);

        // 寫檔後從磁碟讀回再驗證一次，確認落地的內容也正確。
        var reloaded = new SeedDataSet
        {
            Users = Read<User>(seedDir), Boards = Read<Board>(seedDir), BoardMembers = Read<BoardMember>(seedDir),
            BoardColumns = Read<BoardColumn>(seedDir), Cards = Read<Card>(seedDir), Labels = Read<Label>(seedDir),
            Milestones = Read<Milestone>(seedDir),
            Comments = Read<Comment>(seedDir), ActivityLogs = Read<ActivityLog>(seedDir)
        };
        report = SeedVerifier.Verify(reloaded);
        if (!report.Passed) return report;

        JsonFileRepository<User>.OverwriteAppData(env.ContentRootPath, reloaded.Users);
        JsonFileRepository<Board>.OverwriteAppData(env.ContentRootPath, reloaded.Boards);
        JsonFileRepository<BoardMember>.OverwriteAppData(env.ContentRootPath, reloaded.BoardMembers);
        JsonFileRepository<BoardColumn>.OverwriteAppData(env.ContentRootPath, reloaded.BoardColumns);
        JsonFileRepository<Card>.OverwriteAppData(env.ContentRootPath, reloaded.Cards);
        JsonFileRepository<Label>.OverwriteAppData(env.ContentRootPath, reloaded.Labels);
        JsonFileRepository<Milestone>.OverwriteAppData(env.ContentRootPath, reloaded.Milestones);
        JsonFileRepository<Comment>.OverwriteAppData(env.ContentRootPath, reloaded.Comments);
        JsonFileRepository<ActivityLog>.OverwriteAppData(env.ContentRootPath, reloaded.ActivityLogs);
        return report;
    }

    private static void WriteSeed<T>(string dir, List<T> items) where T : class, IEntity =>
        File.WriteAllText(Path.Combine(dir, JsonFileRepository<T>.FileNameFor()), JsonSerializer.Serialize(items, JsonDefaults.Options));

    private static List<T> Read<T>(string dir) where T : class, IEntity =>
        JsonSerializer.Deserialize<List<T>>(File.ReadAllText(Path.Combine(dir, JsonFileRepository<T>.FileNameFor())), JsonDefaults.Options) ?? [];
}
