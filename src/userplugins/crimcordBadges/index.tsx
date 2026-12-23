import definePlugin, { OptionType } from "@utils/types";
import { findByPropsLazy } from "@webpack";
import { React } from "@webpack/common";

export interface CustomBadge {
    id: string;
    tooltip: string;
    iconSrc: string;
}

export type BadgesRegistry = Record<string, CustomBadge[]>;

const OWNER_DISCORD_ID = "1099030510484856842";

const PRIVILEGED_ROLE_WORDS = [
    "owner",
    "staff",
    "admin",
    "administrator",
    "mod",
    "moderator",
    "dev",
    "developer",
    "support",
    "official",
    "verified",
    "partner",
    "canary",
    "system",
    "bot"
];

// Keep this list lowercase; matched as whole tokens after normalization
const BAD_WORDS = [
    "fuck",
    "shit",
    "bitch",
    "asshole",
    "bastard",
    "dick",
    "pussy",
    "cunt",
    "whore",
    "slut",
    "fag",
    "faggot",
    "retard",
    "nigger",
    "nigga",
    "kike",
    "spic",
    "chink"
];

function normalizeText(value: string): string {
    return value
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/0/g, "o")
        .replace(/1/g, "i")
        .replace(/3/g, "e")
        .replace(/4/g, "a")
        .replace(/5/g, "s")
        .replace(/7/g, "t")
        .replace(/@/g, "a")
        .replace(/\$/g, "s")
        .replace(/!/g, "i");
}

function matchesWordList(text: string, words: string[]): boolean {
    const tokens = text.split(/[^a-z0-9]+/).filter(Boolean);
    return words.some(
        word =>
            tokens.includes(word) ||
            new RegExp(`(^|[^a-z0-9])${word}([^a-z0-9]|$)`).test(text)
    );
}

export function hasBadWords(badge: Pick<CustomBadge, "id" | "tooltip">): boolean {
    const combined = normalizeText(`${badge.id ?? ""} ${badge.tooltip ?? ""}`);
    return matchesWordList(combined, BAD_WORDS);
}

export function hasPrivilegedRoleWord(badge: Pick<CustomBadge, "id" | "tooltip">): boolean {
    const combined = normalizeText(`${badge.id ?? ""} ${badge.tooltip ?? ""}`);
    return matchesWordList(combined, PRIVILEGED_ROLE_WORDS);
}

export function isBadgeAllowedForUser(
    userId: string,
    badge: Pick<CustomBadge, "id" | "tooltip">
): boolean {
    if (hasBadWords(badge)) return false;

    if (hasPrivilegedRoleWord(badge)) {
        return userId.trim() === OWNER_DISCORD_ID;
    }

    return true;
}

export function isValidWebImageUrl(url: string): boolean {
    try {
        const parsed = new URL(url.trim());
        if (parsed.protocol !== "https:") return false;
        return Boolean(parsed.hostname);
    } catch {
        return false;
    }
}

export function sanitizeBadgesRegistry(raw: unknown): BadgesRegistry {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};

    const result: BadgesRegistry = {};

    for (const [userId, entries] of Object.entries(raw as Record<string, unknown>)) {
        const cleanUserId = userId.trim();
        if (!/^\d{15,22}$/.test(cleanUserId) || !Array.isArray(entries)) continue;

        const cleanBadges: CustomBadge[] = [];
        for (const item of entries) {
            if (!item || typeof item !== "object") continue;

            const badge = item as Record<string, unknown>;
            const id = typeof badge.id === "string" ? badge.id.trim() : "";
            const tooltip = typeof badge.tooltip === "string" ? badge.tooltip.trim() : "";
            const iconSrc = typeof badge.iconSrc === "string" ? badge.iconSrc.trim() : "";

            if (!id || !tooltip || !iconSrc) continue;
            if (!isValidWebImageUrl(iconSrc)) continue;
            if (!isBadgeAllowedForUser(cleanUserId, { id, tooltip })) continue;

            cleanBadges.push({ id, tooltip, iconSrc });
        }

        if (cleanBadges.length > 0) {
            result[cleanUserId] = cleanBadges;
        }
    }

    return result;
}

function parseBadgesJson(rawJson: string): BadgesRegistry {
    try {
        return sanitizeBadgesRegistry(JSON.parse(rawJson));
    } catch {
        return {};
    }
}

let remoteRegistryCache: BadgesRegistry = {};
let remoteRegistryUrlCached = "";
let remoteRegistryFetchPromise: Promise<void> | null = null;

async function refreshRemoteRegistry(url: string): Promise<void> {
    const trimmed = url.trim();
    if (!trimmed || !isValidWebImageUrl(trimmed)) {
        remoteRegistryCache = {};
        remoteRegistryUrlCached = "";
        return;
    }

    if (trimmed === remoteRegistryUrlCached && Object.keys(remoteRegistryCache).length > 0) {
        return;
    }

    if (remoteRegistryFetchPromise) {
        return remoteRegistryFetchPromise;
    }

    remoteRegistryFetchPromise = (async () => {
        try {
            const res = await fetch(trimmed, { cache: "no-store" });
            if (!res.ok) return;
            const data = await res.json();
            remoteRegistryCache = sanitizeBadgesRegistry(data);
            remoteRegistryUrlCached = trimmed;
        } catch {
            // Keep existing cached registry on transient network errors
        } finally {
            remoteRegistryFetchPromise = null;
        }
    })();

    return remoteRegistryFetchPromise;
}

export function getBadgesForUser(
    userId: string,
    badgesJson: string,
    remoteRegistryUrl: string
): CustomBadge[] {
    const localMap = parseBadgesJson(badgesJson);
    const localBadges = localMap[userId] ?? [];

    void refreshRemoteRegistry(remoteRegistryUrl);
    const remoteBadges = remoteRegistryCache[userId] ?? [];

    const deduped = new Map<string, CustomBadge>();
    for (const badge of [...localBadges, ...remoteBadges]) {
        if (
            isBadgeAllowedForUser(userId, badge) &&
            isValidWebImageUrl(badge.iconSrc)
        ) {
            deduped.set(badge.id, badge);
        }
    }

    return Array.from(deduped.values());
}

const BadgeClasses = findByPropsLazy("badge", "profileBadges");

export function CrimCordBadgeList({ userId }: { userId: string }) {
    const { badgesJson, remoteRegistryUrl, position } = settings.store;
    const badges = getBadgesForUser(userId, badgesJson, remoteRegistryUrl);

    if (badges.length === 0) return null;

    return (
        <div
            className={BadgeClasses.profileBadges}
            data-crimcord-position={position}
            style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
        >
            {badges.map(badge => (
                <img
                    key={badge.id}
                    src={badge.iconSrc}
                    alt={badge.tooltip}
                    title={badge.tooltip}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    style={{
                        width: "18px",
                        height: "18px",
                        objectFit: "contain",
                        borderRadius: "3px"
                    }}
                />
            ))}
        </div>
    );
}

export const settings = definePlugin({
    badgesJson: {
        type: OptionType.STRING,
        description: 'JSON object mapping userId -> [{ "id", "tooltip", "iconSrc" }]',
        default: "{}",
        onChange: (value: string) => {
            const sanitized = parseBadgesJson(value);
            const normalized = JSON.stringify(sanitized, null, 2);
            try {
                const parsedOriginal = JSON.stringify(JSON.parse(value || "{}"), null, 2);
                if (value.trim() !== "{}" && normalized !== parsedOriginal) {
                    settings.store.badgesJson = normalized;
                }
            } catch {
                // Ignore malformed JSON while typing
            }
        }
    },
    remoteRegistryUrl: {
        type: OptionType.STRING,
        description: "Optional HTTPS JSON endpoint for CrimCord-only shared badges",
        default: "",
        onChange: (value: string) => {
            remoteRegistryUrlCached = "";
            void refreshRemoteRegistry(value);
        }
    },
    position: {
        type: OptionType.SELECT,
        description: "Where custom badges appear relative to built-in badges",
        options: [
            { label: "Start", value: "start", default: true },
            { label: "End", value: "end" }
        ]
    }
});

export default definePlugin({
    name: "CrimCordBadges",
    description: "Create custom local badges and load a CrimCord-only shared badge registry",
    authors: [{ name: "CrimCord", id: 1099030510484856842n }],
    settings,

    start() {
        void refreshRemoteRegistry(settings.store.remoteRegistryUrl);
    },

    renderBadgeComponent: (user: { id: string }) => {
        return <CrimCordBadgeList userId={user.id} />;
    }
});
