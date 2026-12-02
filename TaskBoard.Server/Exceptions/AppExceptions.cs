namespace TaskBoard.Server.Exceptions;

/// <summary>違反商業規則或輸入不合法 → 400。</summary>
public class BusinessRuleException(string message) : Exception(message);

/// <summary>未登入或帳號密碼錯誤 → 401。</summary>
public class UnauthorizedException(string message = "請先登入。") : Exception(message);

/// <summary>權限不足 → 403。</summary>
public class ForbiddenException(string message = "您沒有權限執行此操作。") : Exception(message);

/// <summary>資源不存在（或對使用者不可見）→ 404。</summary>
public class NotFoundException(string message = "找不到指定的資料。") : Exception(message);

/// <summary>樂觀鎖版本衝突 → 409，附最新資料。</summary>
public class ConcurrencyException(object latest, string message = "資料已被其他人更新，請重新載入後再試。")
    : Exception(message)
{
    public object Latest { get; } = latest;
}
