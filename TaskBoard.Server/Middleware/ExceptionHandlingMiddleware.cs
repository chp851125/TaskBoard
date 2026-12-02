using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Infrastructure;

namespace TaskBoard.Server.Middleware;

public class ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (Exception ex) when (!context.Response.HasStarted)
        {
            var (status, title) = ex switch
            {
                BusinessRuleException => (StatusCodes.Status400BadRequest, "違反規則"),
                UnauthorizedException => (StatusCodes.Status401Unauthorized, "未登入"),
                ForbiddenException => (StatusCodes.Status403Forbidden, "權限不足"),
                NotFoundException => (StatusCodes.Status404NotFound, "找不到資料"),
                ConcurrencyException => (StatusCodes.Status409Conflict, "版本衝突"),
                _ => (StatusCodes.Status500InternalServerError, "伺服器錯誤")
            };

            if (status == StatusCodes.Status500InternalServerError)
                logger.LogError(ex, "未處理的例外");

            var problem = new ProblemDetails
            {
                Status = status,
                Title = title,
                Detail = status == StatusCodes.Status500InternalServerError ? "系統發生未預期的錯誤，請稍後再試。" : ex.Message,
                Instance = context.Request.Path
            };
            if (ex is ConcurrencyException concurrency)
                problem.Extensions["latest"] = concurrency.Latest;

            context.Response.Clear();
            context.Response.StatusCode = status;
            context.Response.ContentType = "application/problem+json; charset=utf-8";
            await context.Response.WriteAsync(JsonSerializer.Serialize(problem, JsonDefaults.Options));
        }
    }
}
