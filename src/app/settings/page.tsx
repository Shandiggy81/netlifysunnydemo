import { SettingsPanel } from "@/components/settings/settings-panel";

export default function SettingsPage() {
  const envStatus = {
    openWeather: Boolean(process.env.OPENWEATHER_API_KEY),
    mapbox: Boolean(process.env.NEXT_PUBLIC_MAPBOX_TOKEN),
    openai: Boolean(process.env.OPENAI_API_KEY),
  };
  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-muted-foreground">Local controls</p>
        <h1 className="text-3xl font-semibold">Settings</h1>
      </div>
      <SettingsPanel envStatus={envStatus} />
    </div>
  );
}
