"use client";

import { useAuth } from "@clerk/nextjs";
import { api } from "@workspace/backend/api";
import type { PublicFile } from "@workspace/backend/types";
import {
	Button,
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
	InfiniteScrollTrigger,
	Separator,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	useInfiniteScroll,
} from "@workspace/ui";
import { usePaginatedQuery } from "convex-helpers/react/cache/hooks";
import { BookOpenIcon, FileText, GlobeIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { helpCenterPath } from "@/features/help-center/config/paths";
import { DeleteFileDialog } from "../delete-file-dialog";
import { FileRow } from "../file-row";
import { UploadDialog } from "../upload-dialog";
import { WebCrawlerDialog } from "../web-crawler-dialog";

export const FilesView = () => {
	const { orgId } = useAuth();
	const files = usePaginatedQuery(
		api.private.files.list,
		{},
		{
			initialNumItems: 10,
		},
	);

	const {
		topElementRef,
		handleLoadMore,
		canLoadMore,
		isLoadingFirstPage,
		isLoadingMore,
	} = useInfiniteScroll({
		status: files.status,
		loadMore: files.loadMore,
		loadSize: 10,
	});

	const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
	const [crawlerDialogOpen, setCrawlerDialogOpen] = useState(false);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [selectedFile, setSelectedFile] = useState<PublicFile | null>(null);
	const helpCenterHref = orgId
		? helpCenterPath({ locale: "en", organizationId: orgId })
		: "/help";

	const handleDeleteClick = (file: PublicFile) => {
		setSelectedFile(file);
		setDeleteDialogOpen(true);
	};

	const handleFileDeleted = () => {
		setSelectedFile(null);
	};

	return (
		<div className="h-full w-full bg-background dark:bg-neutral-900">
			<div className="max-w-6xl mx-auto">
				<DeleteFileDialog
					onOpenChange={setDeleteDialogOpen}
					open={deleteDialogOpen}
					file={selectedFile}
					onDeleted={handleFileDeleted}
				/>
				<UploadDialog
					onOpenChange={setUploadDialogOpen}
					open={uploadDialogOpen}
				/>
				<WebCrawlerDialog
					onOpenChange={setCrawlerDialogOpen}
					open={crawlerDialogOpen}
				/>
				<div className="min-h-screen p-6 md:p-12">
					<div className="space-y-12">
						<div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
							<div className="space-y-4">
								<h1 className="text-4xl font-bold tracking-tight md:text-6xl">
									Manage your <br />
									<span className="bg-gradient-to-r from-primary to-primary/50 bg-clip-text text-transparent">
										documents
									</span>
								</h1>
								<p className="max-w-md text-lg text-muted-foreground">
									Upload and organize files to train your AI assistant
									effectively.
								</p>
							</div>

							<div className="flex flex-wrap items-center gap-3">
								<Button
									asChild
									variant="outline"
									size="lg"
									className="h-12 rounded-xl border-border/50 bg-background/50 hover:bg-background"
								>
									<Link href={helpCenterHref}>
										<BookOpenIcon className="mr-2 h-4 w-4" />
										View public help center
									</Link>
								</Button>
								<Button
									variant="outline"
									size="lg"
									className="h-12 rounded-xl border-border/50 bg-background/50 hover:bg-background"
									onClick={() => setCrawlerDialogOpen(true)}
								>
									<GlobeIcon className="mr-2 h-4 w-4" />
									Crawl Website
								</Button>
								<Button
									asChild
									variant="outline"
									size="lg"
									className="h-12 rounded-xl border-border/50 bg-background/50 hover:bg-background"
								>
									<Link href="/circular-assistant">
										<FileText className="mr-2 h-4 w-4" />
										Circular Assistant
									</Link>
								</Button>
								<Button
									size="lg"
									className="h-12 rounded-xl shadow-lg shadow-primary/20"
									onClick={() => setUploadDialogOpen(true)}
								>
									<PlusIcon className="mr-2 h-4 w-4" />
									Add New File
								</Button>
							</div>
						</div>

						<Separator className="bg-border/50" />

						<div className="overflow-hidden rounded-3xl border border-white/10 bg-white/5 dark:bg-black/20">
							<div className="bg-background/50">
								<Table>
									<TableHeader>
										<TableRow className="hover:bg-transparent border-border/50">
											<TableHead className="px-6 py-4 font-medium">
												Name
											</TableHead>
											<TableHead className="px-6 py-4 font-medium">
												Type
											</TableHead>
											<TableHead className="px-6 py-4 font-medium">
												Size
											</TableHead>
											<TableHead className="px-6 py-4 font-medium">
												Status
											</TableHead>
											<TableHead className="px-6 py-4 font-medium text-right">
												Actions
											</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{(() => {
											if (isLoadingFirstPage) {
												return (
													<TableRow>
														<TableCell className="h-32 text-center" colSpan={5}>
															<div className="flex items-center justify-center gap-2 text-muted-foreground">
																<div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
																Loading Files...
															</div>
														</TableCell>
													</TableRow>
												);
											}
											if (files.results.length === 0) {
												return (
													<TableRow>
														<TableCell className="h-64 text-center" colSpan={5}>
															<Empty className="border-0">
																<EmptyHeader>
																	<EmptyMedia variant="icon">
																		<FileText />
																	</EmptyMedia>
																	<EmptyTitle>No documents yet</EmptyTitle>
																	<EmptyDescription>
																		Upload a file or crawl a website to build
																		your knowledge base.
																	</EmptyDescription>
																</EmptyHeader>
																<EmptyContent>
																	<Button
																		onClick={() => setUploadDialogOpen(true)}
																	>
																		Add your first document
																	</Button>
																</EmptyContent>
															</Empty>
														</TableCell>
													</TableRow>
												);
											}

											return files.results.map((file) => (
												<FileRow
													file={file}
													key={file.id}
													onDelete={handleDeleteClick}
												/>
											));
										})()}
									</TableBody>
								</Table>
							</div>
							{!isLoadingFirstPage && files.results.length > 0 && (
								<div className="border-t border-border/50 bg-background/30 p-4">
									<InfiniteScrollTrigger
										canLoadMore={canLoadMore}
										isLoadingMore={isLoadingMore}
										onLoadMore={handleLoadMore}
										ref={topElementRef}
									/>
								</div>
							)}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};
