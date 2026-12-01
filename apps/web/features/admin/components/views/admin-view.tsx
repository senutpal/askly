"use client";

import { api } from "@workspace/backend/api";
import {
	Badge,
	Button,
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

const ROLES = ["admin", "operator", "viewer"] as const;
type Role = (typeof ROLES)[number];

export const AdminView = () => {
	const myRole = useQuery(api.private.memberships.myRole);
	const memberships = useQuery(api.private.memberships.list);
	const setRole = useMutation(api.private.memberships.setRole);
	const remove = useMutation(api.private.memberships.remove);

	const [userId, setUserId] = useState("");
	const [role, setRoleValue] = useState<Role>("operator");
	const [department, setDepartment] = useState("");
	const [saving, setSaving] = useState(false);

	const isAdmin = myRole?.isAdmin === true;

	const onSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (userId.trim().length === 0) {
			toast.error("Enter a user id");
			return;
		}
		setSaving(true);
		try {
			await setRole({
				userId: userId.trim(),
				role,
				department: department.trim() || undefined,
			});
			toast.success("Role saved");
			setUserId("");
			setDepartment("");
		} catch (error) {
			logger.error("membership save failed", { error: describeError(error) });
			toast.error("Could not save role");
		} finally {
			setSaving(false);
		}
	};

	const onRemove = async (targetUserId: string) => {
		try {
			await remove({ userId: targetUserId });
			toast.success("Membership reset to default");
		} catch (error) {
			logger.error("membership remove failed", { error: describeError(error) });
			toast.error("Could not update membership");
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
						onChange={(e) => setUserId(e.target.value)}
					/>
					<Select
						value={role}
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
						placeholder="Department (optional)"
						value={department}
						onChange={(e) => setDepartment(e.target.value)}
					/>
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
		</div>
	);
};
