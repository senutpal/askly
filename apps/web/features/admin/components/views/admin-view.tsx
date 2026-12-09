"use client";

import { api } from "@workspace/backend/api";
import {
	Badge,
	Button,
	Checkbox,
	Input,
	Label,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@workspace/ui";
import { useMutation, useQuery } from "convex/react";
import { Shield } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { describeError, logger } from "@/lib/logger";
import { DiagnosticsPanel } from "../diagnostics-panel";
import { SourceLinkHealthPanel } from "../source-link-health-panel";

const ROLES = ["admin", "operator", "viewer"] as const;
type Role = (typeof ROLES)[number];

const page =
	"min-h-svh w-full bg-canvas text-foreground selection:bg-primary/15 selection:text-foreground";
const wrap = "mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8";
const fieldLabel = "text-xs font-medium text-ink-muted";

const AdminHeader = ({ role }: { role: string }) => (
	<header className="mb-8 flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-end sm:justify-between">
		<div className="flex items-start gap-3">
			<div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface-1 text-ink-muted">
				<Shield className="size-4" strokeWidth={1.5} />
			</div>
			<div className="min-w-0">
				<h1 className="text-2xl font-semibold tracking-tight text-foreground">
					Access control
				</h1>
				<p className="mt-1 max-w-xl text-sm text-ink-subtle">
					Roles and departments for members, or organization defaults.
				</p>
			</div>
		</div>
		<span className="w-fit rounded-md border border-hairline bg-surface-2 px-2 py-0.5 font-mono text-xs text-ink-muted">
			{role}
		</span>
	</header>
);

export const AdminView = () => {
	const myRole = useQuery(api.private.memberships.myRole);
	const isAdmin = myRole?.isAdmin === true;
	const memberships = useQuery(
		api.private.memberships.list,
		isAdmin ? {} : "skip",
	);
	const setRole = useMutation(api.private.memberships.setRole);
	const remove = useMutation(api.private.memberships.remove);

	const [userId, setUserId] = useState("");
	const [role, setRoleValue] = useState<Role>("operator");
	const [department, setDepartment] = useState("");
	const [updateDepartment, setUpdateDepartment] = useState(false);
	const [saving, setSaving] = useState(false);

	const trimmedUserId = userId.trim();
	const targetMembership = (memberships ?? []).find(
		(m) => m.userId === trimmedUserId,
	);
	const currentDepartment = targetMembership?.department ?? null;

	const onSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (trimmedUserId.length === 0) {
			toast.error("Enter a user id");
			return;
		}

		const submittedUserId = trimmedUserId;
		const submittedDepartment = department.trim();
		const sentDepartment = updateDepartment;

		setSaving(true);
		try {
			await setRole({
				userId: submittedUserId,
				role,
				...(sentDepartment ? { department: submittedDepartment } : {}),
			});
			toast.success("Role saved");
			setUserId((prev) => (prev.trim() === submittedUserId ? "" : prev));
			setDepartment((prev) =>
				prev.trim() === submittedDepartment ? "" : prev,
			);
			setUpdateDepartment((prev) => (sentDepartment ? false : prev));
		} catch (error) {
			logger.error("membership save failed", { error: describeError(error) });
			toast.error("Could not save role");
		} finally {
			setSaving(false);
		}
	};

	const onRemove = async (targetUserId: string) => {
		if (saving) return;
		setSaving(true);
		try {
			await remove({ userId: targetUserId });
			toast.success("Membership reset to default");
		} catch (error) {
			logger.error("membership remove failed", { error: describeError(error) });
			toast.error("Could not update membership");
		} finally {
			setSaving(false);
		}
	};

	if (myRole === undefined) {
		return (
			<div className="min-h-svh w-full bg-canvas">
				<div className={`${wrap} space-y-6`}>
					<div className="h-24 animate-pulse rounded-lg bg-surface-2" />
					<div className="h-56 animate-pulse rounded-lg bg-surface-2" />
				</div>
			</div>
		);
	}

	if (!isAdmin) {
		return (
			<div className={page}>
				<div className={wrap}>
					<AdminHeader role={myRole.role} />
					<p className="rounded-lg border border-hairline bg-surface-1 px-4 py-4 text-sm text-ink-subtle">
						Only admins can manage roles and diagnostics. Your role is{" "}
						<span className="font-medium text-foreground">{myRole.role}</span>
						{myRole.department ? ` in ${myRole.department}` : ""}.
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className={page}>
			<div className={wrap}>
				<AdminHeader role={myRole.role} />

				<section className="overflow-hidden rounded-lg border border-hairline bg-surface-1">
					<header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline px-4 py-3 sm:px-5">
						<h2 className="text-sm font-medium text-foreground">Membership</h2>
						<span className="text-xs tabular-nums text-ink-subtle">
							{memberships?.length ?? 0} explicit
						</span>
					</header>

					<form className="space-y-4 px-4 py-4 sm:px-5" onSubmit={onSubmit}>
						<div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.5fr)]">
							<div className="space-y-1.5">
								<Label className={fieldLabel} htmlFor="member-id">
									User id
								</Label>
								<Input
									id="member-id"
									className="font-mono"
									placeholder="user_..."
									value={userId}
									disabled={saving}
									onChange={(e) => setUserId(e.target.value)}
								/>
							</div>
							<div className="space-y-1.5">
								<Label className={fieldLabel} htmlFor="member-role">
									Role
								</Label>
								<Select
									value={role}
									disabled={saving}
									onValueChange={(value) => setRoleValue(value as Role)}
								>
									<SelectTrigger id="member-role" className="w-full">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{ROLES.map((r) => (
											<SelectItem key={r} value={r}>
												{r}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-1.5">
								<Label className={fieldLabel} htmlFor="member-department">
									Department
								</Label>
								<Input
									id="member-department"
									placeholder="org-wide"
									value={department}
									disabled={saving || !updateDepartment}
									onChange={(e) => setDepartment(e.target.value)}
								/>
							</div>
						</div>

						<div className="flex flex-wrap items-center justify-between gap-3">
							<label
								className="flex items-center gap-2 text-sm text-ink-muted"
								htmlFor="update-department"
							>
								<Checkbox
									id="update-department"
									checked={updateDepartment}
									disabled={saving}
									onCheckedChange={(checked) =>
										setUpdateDepartment(checked === true)
									}
								/>
								Update department
								<span className="text-xs text-ink-subtle">
									blank sets org-wide
								</span>
							</label>
							<span className="text-xs text-ink-subtle">
								Current:{" "}
								<span className="font-mono text-ink-muted">
									{currentDepartment ?? "org-wide"}
								</span>
							</span>
						</div>

						<Button type="submit" size="sm" disabled={saving}>
							Save role
						</Button>
					</form>

					<div className="border-t border-hairline">
						{memberships === undefined ? (
							<p className="px-4 py-4 text-sm text-ink-subtle sm:px-5">
								Loading memberships…
							</p>
						) : memberships.length === 0 ? (
							<p className="px-4 py-4 text-sm text-ink-subtle sm:px-5">
								No explicit memberships. Members use their default role.
							</p>
						) : (
							<ul className="divide-y divide-hairline">
								{memberships.map((m) => (
									<li
										key={`${m.organizationId}:${m.userId}`}
										className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-5"
									>
										<div className="flex min-w-0 flex-wrap items-center gap-2">
											<span className="truncate font-mono text-xs text-ink-muted">
												{m.userId}
											</span>
											<Badge
												variant={m.role === "admin" ? "default" : "secondary"}
											>
												{m.role}
											</Badge>
											{m.department ? (
												<span className="rounded-md border border-hairline bg-surface-2 px-1.5 py-0.5 text-[11px] text-ink-subtle">
													{m.department}
												</span>
											) : null}
										</div>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											className="text-ink-subtle hover:text-error"
											disabled={saving}
											onClick={() => onRemove(m.userId)}
										>
											Reset
										</Button>
									</li>
								))}
							</ul>
						)}
					</div>
				</section>

				<SourceLinkHealthPanel />
				<DiagnosticsPanel enabled={isAdmin} />
			</div>
		</div>
	);
};
