import { loadDataset } from "@/lib/dataset";
import { ReplyAnalyzer } from "@/components/reply-analyzer/reply-analyzer";

export default function ReplyAnalyzerPage() {
  const dataset = loadDataset();
  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-muted-foreground">Draft-only, no sending</p>
        <h1 className="text-3xl font-semibold">Reply analyzer</h1>
      </div>
      <ReplyAnalyzer dataset={dataset} />
    </div>
  );
}
