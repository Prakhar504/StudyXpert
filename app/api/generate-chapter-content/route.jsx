import { NextResponse } from "next/server";

// Minimal handlers to ensure this file is a proper module for Next.js builds.
export async function GET() {
	return NextResponse.json({ ok: true, message: "generate-chapter-content GET handler placeholder" });
}

export async function POST(req) {
	try {
		// Placeholder: echo received JSON body
		const body = await req.json().catch(() => ({}));
		return NextResponse.json({ ok: true, received: body });
	} catch (err) {
		return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
	}
}
