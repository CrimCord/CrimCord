import { definePluginSettings } from "@api/Settings";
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

const GuildMemberStore = findByPropsLazy("getMember", "getMembers");
const SelectedGuildStore = findByPropsLazy("getGuildId", "getLastSelectedGuildId");
const BadgeClasses = findByPropsLazy("badge", "profileBadges");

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

function sanitizeBadgeArray(raw: unknown, userId: string): CustomBadge[] {
    if (!Array.isArray(raw)) return [];

    const cleanBadges: CustomBadge[] = [];
    for (const item of raw) {
        if (!item || typeof item !== "object") continue;

        const badge = item as Record<string, unknown>;
        const id = typeof badge.id === "string" ? badge.id.trim() : "";
        const tooltip = typeof badge.tooltip === "string" ? badge.tooltip.trim() : "";
        const iconSrc = typeof badge.iconSrc === "string" ? badge.iconSrc.trim() : "";

        if (!id || !tooltip || !iconSrc) continue;
        if (!isValidWebImageUrl(iconSrc)) continue;
        if (!isBadgeAllowedForUser(userId, { id, tooltip })) continue;

        cleanBadges.push({ id, tooltip, iconSrc });
    }

    return cleanBadges;
}

export function sanitizeBadgesRegistry(raw: unknown): BadgesRegistry {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};

    const result: BadgesRegistry = {};

    for (const [userId, entries] of Object.entries(raw as Record<string, unknown>)) {
        const cleanUserId = userId.trim();
        if (!/^\d{15,22}$/.test(cleanUserId)) continue;

        const cleanBadges = sanitizeBadgeArray(entries, cleanUserId);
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

function parseBoosterBadgePool(rawJson: string): CustomBadge[] {
    try {
        const parsed = JSON.parse(rawJson || "[]");
        if (!Array.isArray(parsed)) return [];
        return sanitizeBadgeArray(parsed, OWNER_DISCORD_ID);
    } catch {
        return [];
    }
}

function parseGuildIds(rawIds: string): string[] {
    return rawIds
        .split(/[,\s]+/)
        .map(id => id.trim())
        .filter(id => /^\d{15,22}$/.test(id));
}

export function isServerBooster(userId: string, guildIdsCsv: string): boolean {
    const cleanUserId = userId.trim();
    if (!/^\d{15,22}$/.test(cleanUserId)) return false;

    const configuredGuilds = parseGuildIds(guildIdsCsv);
    const activeGuildId = SelectedGuildStore?.getGuildId?.();
    const candidateGuilds = configuredGuilds.length > 0
        ? configuredGuilds
        : activeGuildId
            ? [String(activeGuildId)]
            : [];

    for (const guildId of candidateGuilds) {
        const member = GuildMemberStore?.getMember?.(guildId, cleanUserId);
        if (member?.premiumSince) {
            return true;
        }
    }

    return false;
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

function buildTierFallbackBadges(
    prefix: string,
    tooltipBase: string,
    count: number,
    pool: CustomBadge[],
    fallbackIconSrc: string
): CustomBadge[] {
    const items: CustomBadge[] = [];

    for (let i = 0; i < count; i++) {
        const fromPool = pool[i];
        if (fromPool && isValidWebImageUrl(fromPool.iconSrc)) {
            items.push(fromPool);
            continue;
        }

        if (!fallbackIconSrc || !isValidWebImageUrl(fallbackIconSrc)) {
            break;
        }

        items.push({
            id: `${prefix}-${i + 1}`,
            tooltip: `${tooltipBase} #${i + 1}`,
            iconSrc: fallbackIconSrc
        });
    }

    return items;
}

export function getBadgesForUser(
    userId: string,
    badgesJson: string,
    remoteRegistryUrl: string,
    options?: {
        boosterGuildIds?: string;
        boosterBadgesJson?: string;
        boosterMinBadges?: number;
        ownerMinBadges?: number;
    }
): CustomBadge[] {
    const cleanUserId = userId.trim();
    const localMap = parseBadgesJson(badgesJson);
    const localBadges = localMap[cleanUserId] ?? [];

    void refreshRemoteRegistry(remoteRegistryUrl);
    const remoteBadges = remoteRegistryCache[cleanUserId] ?? [];

    const deduped = new Map<string, CustomBadge>();
    for (const badge of [...localBadges, ...remoteBadges]) {
        if (
            isBadgeAllowedForUser(cleanUserId, badge) &&
            isValidWebImageUrl(badge.iconSrc)
        ) {
            deduped.set(badge.id, badge);
        }
    }

    const isOwner = cleanUserId === OWNER_DISCORD_ID;
    const boosting = isServerBooster(cleanUserId, options?.boosterGuildIds ?? "");
    const boosterMin = Math.max(2, Number(options?.boosterMinBadges) || 2);
    const ownerMin = Math.max(6, Number(options?.ownerMinBadges) || 6);
    const boosterPool = parseBoosterBadgePool(options?.boosterBadgesJson ?? "[]");
    const fallbackIconSrc =
        deduped.values().next().value?.iconSrc ??
        boosterPool[0]?.iconSrc ??
        "";

    if (isOwner) {
        if (deduped.size < ownerMin) {
            const needed = ownerMin - deduped.size;
            const ownerExtras = buildTierFallbackBadges(
                "crimcord-owner",
                "CrimCord Owner Badge",
                needed,
                boosterPool,
                fallbackIconSrc
            );
            for (const badge of ownerExtras) {
                if (!deduped.has(badge.id)) {
                    deduped.set(badge.id, badge);
                }
            }
        }
        return Array.from(deduped.values());
    }

    if (boosting && deduped.size < boosterMin) {
        const needed = boosterMin - deduped.size;
        const boosterExtras = buildTierFallbackBadges(
            "crimcord-booster",
            "CrimCord Booster Badge",
            needed,
            boosterPool,
            fallbackIconSrc
        );
        for (const badge of boosterExtras) {
            if (!deduped.has(badge.id) && isBadgeAllowedForUser(cleanUserId, badge)) {
                deduped.set(badge.id, badge);
            }
        }
    }

    return Array.from(deduped.values());
}

export function CrimCordBadgeList({ userId }: { userId: string }) {
    const {
        badgesJson,
        remoteRegistryUrl,
        position,
        boosterGuildIds,
        boosterBadgesJson,
        boosterMinBadges,
        ownerMinBadges
    } = settings.store;

    const badges = getBadgesForUser(userId, badgesJson, remoteRegistryUrl, {
        boosterGuildIds,
        boosterBadgesJson,
        boosterMinBadges,
        ownerMinBadges
    });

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

export const settings = definePluginSettings({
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
    boosterGuildIds: {
        type: OptionType.STRING,
        description: "Comma-separated guild IDs to check for server boosters (defaults to active guild)",
        default: ""
    },
    boosterBadgesJson: {
        type: OptionType.STRING,
        description: 'JSON array of extra booster badges: [{ "id", "tooltip", "iconSrc" }]',
        default: "[]"
    },
    boosterMinBadges: {
        type: OptionType.NUMBER,
        description: "Minimum badges for server boosters (2+)",
        default: 2
    },
    ownerMinBadges: {
        type: OptionType.NUMBER,
        description: "Minimum badges for CrimCord owner 1099030510484856842 (6+)",
        default: 6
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
