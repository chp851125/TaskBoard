namespace TaskBoard.Server.Infrastructure;

public class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = "TaskBoard";
    public string Audience { get; set; } = "TaskBoard.Client";
    /// <summary>簽章金鑰（至少 32 字元）。開發用放 appsettings.Development.json，其他環境以環境變數提供。</summary>
    public string SigningKey { get; set; } = "";
    public int ExpireHours { get; set; } = 8;
}
