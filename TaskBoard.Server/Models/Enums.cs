namespace TaskBoard.Server.Models;

public enum GlobalRole { Admin, Member }

public enum BoardRole { Owner, Editor, Viewer }

public enum CardPriority { Low, Medium, High, Urgent }

public enum ActivityType
{
    CardCreated,
    CardMoved,
    AssigneeChanged,
    DueDateChanged,
    CardArchived,
    CardRestored,
    CommentAdded,
    CardUpdated
}
