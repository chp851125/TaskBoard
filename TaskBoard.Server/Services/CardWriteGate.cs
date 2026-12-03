namespace TaskBoard.Server.Services;

/// <summary>
/// 所有「讀出卡片 → 判斷 → 寫回」的流程共用的互斥鎖。
/// Repository 只保證單次讀寫，版本比對（B10）、WIP（B3）與 Order 連續（B5）需要整段互斥。
/// 若 Service 另有自己的 Gate，一律先鎖自己的、再鎖本鎖，避免死結。
/// </summary>
public static class CardWriteGate
{
    public static readonly object Sync = new();
}
