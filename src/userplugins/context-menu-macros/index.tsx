import definePlugin from "@utils/types";

export default definePlugin({
    name: "ContextMenuMacros",
    description: "Chains client actions (copy ID, format timestamp, jump to channel) behind one context-menu item.",
    authors: [{ name: "CrimCord", id: 0n }],
    start() {
        console.log("[CrimCord] ContextMenuMacros initialized");
    },
    stop() {
        console.log("[CrimCord] ContextMenuMacros stopped");
    }
});
