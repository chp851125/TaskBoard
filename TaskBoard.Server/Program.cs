using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using TaskBoard.Server.Dev;
using TaskBoard.Server.Infrastructure;
using TaskBoard.Server.Middleware;
using TaskBoard.Server.Repositories;
using TaskBoard.Server.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

var mvc = builder.Services.AddControllers(o =>
{
    // 查詢參數 / 路由值型別不符時的訊息改為繁體中文（屬性與方法參數走不同的訊息）。
    o.ModelBindingMessageProvider.SetAttemptedValueIsInvalidAccessor((value, field) => $"{field} 的值『{value}』不正確。");
    o.ModelBindingMessageProvider.SetNonPropertyAttemptedValueIsInvalidAccessor(value => $"值『{value}』不正確。");
})
.AddJsonOptions(o =>
{
    o.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase));
});
builder.Services.AddSingleton(typeof(IRepository<>), typeof(JsonFileRepository<>));

// JWT 驗證
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.SectionName));
var jwt = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>() ?? new JwtOptions();
if (string.IsNullOrWhiteSpace(jwt.SigningKey) || jwt.SigningKey.Length < 32)
    throw new InvalidOperationException("缺少 Jwt:SigningKey（至少 32 字元）。開發環境見 appsettings.Development.json；其他環境請用環境變數 Jwt__SigningKey 提供。");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.MapInboundClaims = false; // 保留原始 claim 名稱（sub、role）
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt.Issuer,
            ValidateAudience = true,
            ValidAudience = jwt.Audience,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.SigningKey)),
            ClockSkew = TimeSpan.FromMinutes(1),
            NameClaimType = "unique_name",
            RoleClaimType = CurrentUser.RoleClaim
        };
        o.Events = new JwtBearerEvents
        {
            OnChallenge = async ctx =>
            {
                ctx.HandleResponse();
                ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
                ctx.Response.ContentType = "application/problem+json; charset=utf-8";
                var problem = new ProblemDetails
                {
                    Status = StatusCodes.Status401Unauthorized,
                    Title = "未登入",
                    Detail = "請先登入，或登入已逾時。",
                    Instance = ctx.Request.Path
                };
                await ctx.Response.WriteAsync(JsonSerializer.Serialize(problem, JsonDefaults.Options));
            }
        };
    });
builder.Services.AddAuthorization();

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, CurrentUser>();
builder.Services.AddSingleton<ITokenService, TokenService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IBoardAccess, BoardAccess>();
builder.Services.AddScoped<IBoardService, BoardService>();
builder.Services.AddScoped<IBoardMemberService, BoardMemberService>();
builder.Services.AddScoped<IColumnService, ColumnService>();
builder.Services.AddScoped<ILabelService, LabelService>();
builder.Services.AddScoped<IMilestoneService, MilestoneService>();
builder.Services.AddScoped<IDelayReportService, DelayReportService>();
builder.Services.AddScoped<ICardService, CardService>();
builder.Services.AddScoped<ICommentService, CommentService>();
builder.Services.AddScoped<IActivityService, ActivityService>();
builder.Services.AddScoped<IOverviewService, OverviewService>();

// Dev 端點與資料產生器：只有 Development 才註冊，其他環境不存在。
if (builder.Environment.IsDevelopment())
{
    builder.Services.AddSingleton<DevDataService>();
}
else
{
    mvc.ConfigureApplicationPartManager(m => m.FeatureProviders.Add(new DevFeatureProvider()));
}

// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var app = builder.Build();

app.UseMiddleware<ExceptionHandlingMiddleware>();

app.UseDefaultFiles();
app.MapStaticAssets();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapFallbackToFile("/index.html");

app.Run();
