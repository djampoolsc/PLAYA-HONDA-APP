export interface BasicUserDto {
  id: number;
  firstName: string;
  lastName: string;
}

export interface CaseAttachmentDto {
  id: number;
  fileId: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: Date;
}

export interface FollowUpDto<TStatus extends string = string> {
  id: number;
  authorUserId: number | null;
  author: BasicUserDto | null;
  status: TStatus | null;
  message: string;
  createdAt: Date;
}
