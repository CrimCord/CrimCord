/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { Button, ButtonProps } from "@components/Button";
import { Heart } from "@components/Heart";
import { OpenExternalIcon } from "@components/Icons";

export function DonateButton(_props: Partial<ButtonProps> & { equicord?: boolean; }) {
    // CrimCord has no donation page
    return null;
}

export function InviteButton({
    className,
    variant = "none",
    ...props
}: Partial<ButtonProps>) {
    return (
        <Button
            size="medium"
            type="button"
            variant={variant}
            {...props}
            onClick={async e => {
                e.preventDefault();
                VencordNative.native.openExternal("https://media.tenor.com/VqQyx_FNvQoAAAAi/popcat-pop.gif");
            }}
            className={className || "vc-donate-button"}
        >
            Invite
            <OpenExternalIcon className="vc-invite-link" />
        </Button>
    );
}

export function TranslateButton({
    className,
    variant = "none",
    ...props
}: Partial<ButtonProps>) {
    const link = "https://weblate.equicord.org/projects/equicord/";
    return (
        <Button
            size="medium"
            type="button"
            variant={variant}
            {...props}
            onClick={() => VencordNative.native.openExternal(link)}
            className={className || "vc-translate-button"}
        >
            Translate Here
        </Button>
    );
}
