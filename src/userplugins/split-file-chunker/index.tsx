import definePlugin from "@utils/types";

export default definePlugin({
    name: "SplitFileChunker",
    description: "Splits large files into numbered parts with a manifest and reassembles locally.",
    authors: [{ name: "CrimCord", id: 0n }],
    start() {
        console.log("[CrimCord] SplitFileChunker initialized");
    },
    stop() {
        console.log("[CrimCord] SplitFileChunker stopped");
    }
});
