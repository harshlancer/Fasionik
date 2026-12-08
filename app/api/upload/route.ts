import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { getSessionUser } from '@/lib/auth';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const files = formData.getAll('files').filter((f): f is File => f instanceof File);
    if (!files.length) {
      return NextResponse.json({ error: 'No image files provided.' }, { status: 400 });
    }

    const isServerless = Boolean(
      process.env.NETLIFY || process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
    );
    if (!isServerless) {
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
    }
    const urls: string[] = [];

    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: `Unsupported file type: ${file.type || 'unknown'}` },
          { status: 400 }
        );
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      if (isServerless) {
        urls.push(`data:${file.type};base64,${buffer.toString('base64')}`);
      } else {
        const ext = path.extname(file.name) || `.${file.type.split('/')[1] || 'png'}`;
        const filename = `${crypto.randomUUID()}${ext.replace(/[^a-zA-Z0-9.]/g, '')}`;
        await fs.writeFile(path.join(UPLOAD_DIR, filename), buffer);
        urls.push(`/uploads/${filename}`);
      }
    }

    return NextResponse.json({ urls }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Image upload failed.' }, { status: 500 });
  }
}
