import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

export interface CustomBadge {
    userId: string;
    tooltip: string;
    iconUrl: string;
}

const settings = definePluginSettings({
    badgesJson: {
        type: OptionType.STRING,
        description: "JSON array of { userId, tooltip, iconUrl } badges",
        default: "[]",
    },
    remoteRegistryUrl: {
        type: OptionType.STRING,
        description: "Optional HTTPS JSON endpoint for CrimCord-shared badges",
        default: "",
    },
});

export function parseLocalBadges(): CustomBadge[] {
    try {
        const parsed = JSON.parse(settings.store.badgesJson);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export default definePlugin({
    name: "CrimCordBadges",
    description: "Create custom badges and optionally load a CrimCord-only badge registry",
    authors: [{ name: "You", id: 0n }],
    settings,

    async start() {
        const url = settings.store.remoteRegistryUrl.trim();
        if (!url.startsWith("https://")) return;

        try {
            const res = await fetch(url);
            if (!res.ok) return;
            const remoteBadges = await res.json();
            // Merge remoteBadges by userId in your profile-badge decorator/patch
            void remoteBadges;
        } catch {
            // Keep local badges working offline
        }
    },
});
