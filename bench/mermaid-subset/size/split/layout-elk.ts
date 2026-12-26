import mermaid from "mermaid";
import elk from "@mermaid-js/layout-elk";
(window as any).go = async (layout: string) => {
  if (layout === "elk") mermaid.registerLayoutLoaders(elk);
  mermaid.initialize({ startOnLoad: false, layout } as any);
  await mermaid.render("a", "flowchart TB\n subgraph g\n A-->B\n end\n B-->C");
  await mermaid.render("b", "sequenceDiagram\n A->>B: hi");
  return "ok";
};
