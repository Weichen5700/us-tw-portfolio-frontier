#nullable enable
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

string rootDir = Directory.GetCurrentDirectory();
string webDir = Path.GetFullPath(Path.Combine(rootDir, "web"));
if (!Directory.Exists(webDir))
{
    webDir = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "..", "web"));
}

var fileProvider = new PhysicalFileProvider(webDir);
app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = fileProvider });
app.UseStaticFiles(new StaticFileOptions { FileProvider = fileProvider });

app.Run("http://localhost:5088");
