import type { Metadata } from "next";
import { TextDiffClient } from "./TextDiffClient";
import { ToolPageLayout } from "@/components/shared/ToolPageLayout";
import { generateToolMetadata } from "@/lib/toolMetadata";
import { getTool } from "@/lib/tools";

const tool = getTool("text-diff")!;

export const metadata: Metadata = generateToolMetadata(tool);

export default function TextDiffPage() {
  return (
    <ToolPageLayout tool={tool}>
      <TextDiffClient />
    </ToolPageLayout>
  );
}
