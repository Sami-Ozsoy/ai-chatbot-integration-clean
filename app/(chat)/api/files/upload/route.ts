import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/app/(auth)/auth';

// Use Blob instead of File since File is not available in Node.js environment
const FileSchema = z.object({
  file: z
    .instanceof(Blob)
    .refine((file) => file.size <= 5 * 1024 * 1024, {
      message: 'File size should be less than 5MB',
    })
    // Update the file type based on the kind of files you want to accept
    .refine((file) => ['image/jpeg', 'image/png'].includes(file.type), {
      message: 'File type should be JPEG or PNG',
    }),
});

// Simple in-memory storage for files (will be lost on server restart)
// In production, you might want to use a more persistent solution
const fileStorage = new Map<string, { data: string; type: string; name: string }>();

export async function POST(request: Request) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (request.body === null) {
    return new Response('Request body is empty', { status: 400 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as Blob;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const validatedFile = FileSchema.safeParse({ file });

    if (!validatedFile.success) {
      const errorMessage = validatedFile.error.errors
        .map((error) => error.message)
        .join(', ');

      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    // Get filename from formData since Blob doesn't have name property
    const filename = (formData.get('file') as File).name;
    const fileBuffer = await file.arrayBuffer();
    
    // Convert to base64 for storage
    const base64Data = Buffer.from(fileBuffer).toString('base64');
    const fileId = `file-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    
    // Store file in memory
    fileStorage.set(fileId, {
      data: base64Data,
      type: file.type,
      name: filename,
    });

    // Return a URL-like structure similar to what Vercel Blob would return
    const fileUrl = `/api/files/${fileId}`;

    return NextResponse.json({
      url: fileUrl,
      pathname: fileId,
      contentType: file.type,
      size: file.size,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 },
    );
  }
}

// GET handler to retrieve files
export async function GET(request: Request) {
  const url = new URL(request.url);
  const fileId = url.pathname.split('/').pop();

  if (!fileId) {
    return NextResponse.json({ error: 'File ID required' }, { status: 400 });
  }

  const file = fileStorage.get(fileId);

  if (!file) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }

  // Convert base64 back to buffer
  const buffer = Buffer.from(file.data, 'base64');

  return new Response(buffer, {
    headers: {
      'Content-Type': file.type,
      'Content-Disposition': `inline; filename="${file.name}"`,
    },
  });
}