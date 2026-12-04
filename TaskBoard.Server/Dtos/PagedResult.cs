namespace TaskBoard.Server.Dtos;

/// <summary>分頁回應。Page 從 1 起算；超出範圍時 Items 為空。</summary>
public record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount, int TotalPages);
