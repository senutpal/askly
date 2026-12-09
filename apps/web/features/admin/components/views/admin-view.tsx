"use client";

import { api } from "@workspace/backend/api";
import {
	Badge,
	Button,
	Checkbox,
	Input,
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
		return <div className="p-6 text-muted-foreground text-sm">Loading…</div>;
	}

	if (!isAdmin) {
		return (
			<div className="p-6">
				<div className="flex items-center gap-2">
					<Shield className="h-5 w-5" />
					<h1 className="font-semibold text-lg">Access control</h1>
				</div>
				<p className="mt-2 text-muted-foreground text-sm">
					Only admins can manage roles. Your role is{" "}
					<Badge variant="secondary">{myRole.role}</Badge>.
				</p>
			</div>
		);
	}

	return (
		<div className="space-y-8 p-6">
			<div className="flex items-center gap-2">
				<Shield className="h-5 w-5" />
				<h1 className="font-semibold text-lg">Access control</h1>
			</div>

			<form className="space-y-3" onSubmit={onSubmit}>
				<div className="grid gap-3 sm:grid-cols-3">
					<Input
						placeholder="Clerk user id"
						value={userId}
						disabled={saving}
						onChange={(e) => setUserId(e.target.value)}
					/>
					<Select
						value={role}
						disabled={saving}
						onValueChange={(value) => setRoleValue(value as Role)}
					>
						<SelectTrigger>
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
					<Input
						placeholder="Department"
						value={department}
						disabled={saving || !updateDepartment}
						onChange={(e) => setDepartment(e.target.value)}
					/>
				</div>

				<p className="text-muted-foreground text-xs">
					Current department: {currentDepartment ?? "org-wide"}
				</p>

				<div className="flex items-center gap-2 text-sm">
					<Checkbox
						checked={updateDepartment}
						disabled={saving}
						onCheckedChange={(checked) => setUpdateDepartment(checked === true)}
					/>
					<span>
						Update department (blank = org-wide; unchecked keeps current)
					</span>
				</div>

				<Button type="submit" disabled={saving}>
					Save role
				</Button>
			</form>

			<div className="space-y-2">
				{(memberships ?? []).map((m) => (
					<div
						key={`${m.organizationId}:${m.userId}`}
						className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
					>
						<div className="space-x-2">
							<span className="font-medium">{m.userId}</span>
							<Badge variant="secondary">{m.role}</Badge>
							{m.department ? (
								<Badge variant="outline">{m.department}</Badge>
							) : null}
						</div>
						<Button
							type="button"
							variant="ghost"
							disabled={saving}
							onClick={() => onRemove(m.userId)}
						>
							Reset
						</Button>
					</div>
				))}
				{memberships !== undefined && memberships.length === 0 ? (
					<p className="text-muted-foreground text-sm">
						No explicit memberships. Members use their default role.
					</p>
				) : null}
			</div>
			<SourceLinkHealthPanel />
			<DiagnosticsPanel enabled={isAdmin} />
		</div>
	);
};
