namespace TaskBoard.Server.Models;

public class User : IEntity
{
    public int Id { get; set; }
    public string Username { get; set; } = "";
    public string DisplayName { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public GlobalRole Role { get; set; } = GlobalRole.Member;
    public DateTime CreatedAt { get; set; }
}

public class Board : IEntity
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public DateTime CreatedAt { get; set; }
}

public class BoardMember : IEntity
{
    public int Id { get; set; }
    public int BoardId { get; set; }
    public int UserId { get; set; }
    public BoardRole Role { get; set; }
}

public class BoardColumn : IEntity
{
    public int Id { get; set; }
    public int BoardId { get; set; }
    public string Name { get; set; } = "";
    public int Order { get; set; }
    public int? WipLimit { get; set; }
    public bool IsDoneColumn { get; set; }
}

public class Card : IEntity
{
    public int Id { get; set; }
    public int BoardId { get; set; }
    public int ColumnId { get; set; }
    public int Order { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public CardPriority Priority { get; set; } = CardPriority.Medium;
    public DateOnly? DueDate { get; set; }
    public int? AssigneeId { get; set; }
    public List<int> LabelIds { get; set; } = [];
    public bool IsArchived { get; set; }
    public DateTime? CompletedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int Version { get; set; }
}

public class Label : IEntity
{
    public int Id { get; set; }
    public int BoardId { get; set; }
    public string Name { get; set; } = "";
    public string Color { get; set; } = "";
}

public class Comment : IEntity
{
    public int Id { get; set; }
    public int CardId { get; set; }
    public int AuthorId { get; set; }
    public string Content { get; set; } = "";
    public DateTime CreatedAt { get; set; }
}

public class ActivityLog : IEntity
{
    public int Id { get; set; }
    public int BoardId { get; set; }
    public int? CardId { get; set; }
    public int ActorId { get; set; }
    public ActivityType Type { get; set; }
    public string Description { get; set; } = "";
    public DateTime CreatedAt { get; set; }
}
