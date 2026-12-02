using TaskBoard.Server.Exceptions;

namespace TaskBoard.Server.Infrastructure;

/// <summary>共用的輸入驗證（去除前後空白後檢查長度）。違反丟 <see cref="BusinessRuleException"/>。</summary>
public static class InputRules
{
    public static string RequiredText(string? value, string field, int min, int max)
    {
        var text = (value ?? "").Trim();
        if (text.Length < min || text.Length > max)
            throw new BusinessRuleException($"{field}長度須為 {min}~{max} 字。");
        return text;
    }

    public static string OptionalText(string? value, string field, int max)
    {
        var text = (value ?? "").Trim();
        if (text.Length > max)
            throw new BusinessRuleException($"{field}最多 {max} 字。");
        return text;
    }
}
