import { Button } from "@workspace/ui";
import { ArrowRight, type LucideIcon } from "lucide-react";
import Image from "next/image";

export interface Feature {
	icon: LucideIcon;
	label: string;
	description: string;
}

interface PluginCardProps {
	isDisabled?: boolean;
	serviceName: string;
	serviceImage: string;
	features: Feature[];
	onSubmit: () => void;
}

export const PluginCard = ({
	isDisabled,
	serviceName,
	serviceImage,
	features,
	onSubmit,
}: PluginCardProps) => {
	return (
		<div className="w-full rounded-xl border border-hairline bg-surface-1 p-6 sm:p-8">
			<div className="flex flex-col items-center gap-8 lg:flex-row lg:items-start lg:gap-10">
				<div className="flex flex-col items-center gap-6 lg:w-1/3">
					<div className="flex items-center gap-4">
						<div className="flex size-20 items-center justify-center rounded-xl border border-hairline bg-surface-2">
							<Image
								alt="Platform"
								className="size-12 object-contain"
								height={48}
								width={48}
								src="/logo.svg"
							/>
						</div>

						<div className="relative flex w-12 items-center justify-center">
							<div className="h-px w-full bg-hairline-strong" />
							<div className="absolute size-1.5 rounded-full bg-primary" />
						</div>

						<div className="flex size-20 items-center justify-center rounded-xl border border-hairline bg-surface-2">
							<Image
								alt={serviceName}
								className="size-12 rounded-md object-contain"
								height={48}
								width={48}
								src={serviceImage}
							/>
						</div>
					</div>

					<div className="text-center">
						<h3 className="text-lg font-medium tracking-tight">
							Connect {serviceName}
						</h3>
						<p className="mt-1 text-sm text-ink-subtle">
							Add {serviceName} capabilities to your agent.
						</p>
					</div>

					<Button
						className="group w-full max-w-xs"
						size="lg"
						disabled={isDisabled}
						onClick={onSubmit}
					>
						Connect
						<ArrowRight className="transition-transform group-hover:translate-x-0.5" />
					</Button>
				</div>

				<div className="flex-1">
					<div className="grid gap-3 sm:grid-cols-2">
						{features.map((feature) => (
							<div
								key={feature.label}
								className="group flex items-start gap-3 rounded-lg border border-hairline bg-surface-2 p-4 transition-colors hover:bg-surface-3"
							>
								<div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface-1 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
									<feature.icon className="size-4" aria-hidden="true" />
								</div>
								<div>
									<h4 className="text-sm font-medium text-foreground">
										{feature.label}
									</h4>
									<p className="mt-1 text-sm text-ink-subtle">
										{feature.description}
									</p>
								</div>
							</div>
						))}
					</div>
				</div>
			</div>
		</div>
	);
};
