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

const headClass = "h-10 px-6 text-xs font-medium text-ink-subtle";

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

	const renderRows = () => {
		if (isLoadingFirstPage) {
			return (
				<TableRow className="hover:bg-transparent">
					<TableCell className="h-32 text-center" colSpan={5}>
						<output className="flex items-center justify-center gap-2 text-sm text-ink-subtle">
							<div className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
							Loading files
						</output>
					</TableCell>
				</TableRow>
			);
		}

		if (files.results.length === 0) {
			return (
				<TableRow className="hover:bg-transparent">
					<TableCell className="h-64 text-center" colSpan={5}>
						<Empty className="border-0">
							<EmptyHeader>
								<EmptyMedia
									className="border border-hairline bg-surface-2 text-ink-muted"
									variant="icon"
								>
									<FileText />
								</EmptyMedia>
								<EmptyTitle>No documents yet</EmptyTitle>
								<EmptyDescription>
									Upload a file or crawl a website to build your knowledge base.
								</EmptyDescription>
							</EmptyHeader>
							<EmptyContent>
								<Button onClick={() => setUploadDialogOpen(true)}>
									Add your first document
								</Button>
							</EmptyContent>
						</Empty>
					</TableCell>
				</TableRow>
			);
		}

		return files.results.map((file) => (
			<FileRow file={file} key={file.id} onDelete={handleDeleteClick} />
		));
	};

	return (
		<div className="h-full w-full bg-canvas text-foreground">
			<div className="mx-auto max-w-6xl">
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
					<div className="space-y-8">
						<div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
							<div className="space-y-1">
								<h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
									Knowledge base
								</h1>
								<p className="max-w-xl text-sm text-ink-subtle">
									Upload, crawl, and organize the documents your assistant
									searches.
								</p>
							</div>

							<div className="flex flex-wrap items-center gap-2">
								<Button asChild size="lg" variant="outline">
									<Link href={helpCenterHref}>
										<BookOpenIcon />
										Help center
									</Link>
								</Button>
								<Button
									onClick={() => setCrawlerDialogOpen(true)}
									size="lg"
									variant="outline"
								>
									<GlobeIcon />
									Crawl website
								</Button>
								<Button asChild size="lg" variant="outline">
									<Link href="/circular-assistant">
										<FileText />
										Circular assistant
									</Link>
								</Button>
								<Button onClick={() => setUploadDialogOpen(true)} size="lg">
									<PlusIcon />
									Upload file
								</Button>
							</div>
						</div>

						<div className="overflow-hidden rounded-lg border border-hairline bg-surface-1">
							<Table>
								<TableHeader className="bg-surface-2">
									<TableRow className="border-hairline hover:bg-transparent">
										<TableHead className={headClass}>Name</TableHead>
										<TableHead className={`${headClass} w-28`}>Type</TableHead>
										<TableHead className={`${headClass} w-28`}>Size</TableHead>
										<TableHead className={`${headClass} w-36`}>
											Status
										</TableHead>
										<TableHead className={`${headClass} w-20 text-right`}>
											Actions
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>{renderRows()}</TableBody>
							</Table>
							{!isLoadingFirstPage && files.results.length > 0 && (
								<div className="border-t border-hairline bg-surface-1 p-4">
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
