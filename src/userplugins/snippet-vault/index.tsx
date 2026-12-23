import definePlugin from "@utils/types";

export default definePlugin({
    name: "SnippetVault",
    description: "Local markdown and code snippet vault with template placeholders.",
    authors: [{ name: "CrimCord", id: 0n }],
    start() {
        console.log("[CrimCord] SnippetVault initialized");
    },
    stop() {
        console.log("[CrimCord] SnippetVault stopped");
    }
});
