using Microsoft.AspNetCore.Mvc.ApplicationParts;
using Microsoft.AspNetCore.Mvc.Controllers;

namespace TaskBoard.Server.Dev;

/// <summary>非 Development 環境把 Dev 命名空間下的控制器從 MVC 移除，端點不得存在。</summary>
public class DevFeatureProvider : IApplicationFeatureProvider<ControllerFeature>
{
    public void PopulateFeature(IEnumerable<ApplicationPart> parts, ControllerFeature feature)
    {
        foreach (var type in feature.Controllers.Where(t => t.Namespace == typeof(DevFeatureProvider).Namespace).ToList())
            feature.Controllers.Remove(type);
    }
}
