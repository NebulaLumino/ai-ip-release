import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(req: NextRequest) {
  try {
    const { workDescription, workType, collabType, creatorName, recipientName, jurisdiction } = await req.json();

    if (!workDescription) {
      return NextResponse.json({ error: 'Work description is required' }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OPENAI_API_KEY is not configured' }, { status: 500 });
    }

    const openai = new OpenAI({
      apiKey,
      baseURL: 'https://api.deepseek.com/v1',
    });

    const prompt = `You are an expert intellectual property attorney specializing in copyright, trademark, and technology licensing. Generate a comprehensive, legally meaningful IP release/assignment form for the following creative work or intellectual property.

CREATIVE WORK / IP: ${workDescription}
WORK TYPE: ${workType}
COLLABORATION TYPE: ${collabType}
RELEASOR (giving up rights): ${creatorName || '[CREATOR NAME]'}
RECIPIENT (receiving rights): ${recipientName || '[RECIPIENT NAME]'}
JURISDICTION: ${jurisdiction || 'United States'}

Generate a complete IP release / assignment document that includes:

## PARTIES
Full legal names and addresses of:
- Releasor / Assignor (the creator/original owner)
- Recipient / Assignee (the party receiving the rights)

## DESCRIPTION OF WORK / IP
Precise description of the work(s) being released or assigned, including:
- Title(s) if applicable
- Medium / format
- Any registration numbers (copyright, trademark, patent)
- Date of creation

## GRANT OF RIGHTS
Clearly state what rights are being transferred. Depending on ${workType} and ${collabType}:
- Copyright assignment (full or specific rights: reproduction, distribution, public display, derivative works, etc.)
- Moral rights waiver (where applicable — e.g., European jurisdictions)
- Related rights (neighboring rights, sui generis database rights)
- What rights are NOT transferred (if any — such as underlying music composition rights separate from master recording)

## REPRESENTATIONS AND WARRANTIES OF CREATOR/RELEASOR
The creator warrants:
- They are the sole original creator / rightful owner
- The work does not infringe any third party's IP rights
- They have not previously assigned or licensed the rights in a conflicting manner
- If commissioned work: confirm work-for-hire status or that all rights can be transferred
- They have full authority to release these rights

## CONSIDERATION
What the recipient provides in exchange (e.g., "$1 and other good and valuable consideration" or specific payment terms)

## DELIVERY AND FURTHER ASSURANCES
- Creator agrees to execute additional documents to perfect the transfer
- Delivery of underlying files/assets

## MORAL RIGHTS (where applicable)
In ${jurisdiction}, moral rights may not be waivable or may require specific language. Include appropriate clause or note.

## RECORDATION
Instructions for recording the assignment with the relevant IP office (US Copyright Office, USPTO, etc.)

## SURVIVAL
Which provisions survive termination or expiration of the agreement

## GENERAL PROVISIONS
- Entire agreement
- Governing law: ${jurisdiction}
- Dispute resolution
- Severability

## SIGNATURE BLOCKS
Signature, printed name, title (if applicable), and date for both parties

## JURISDICTION NOTES
Note any specific considerations for ${jurisdiction}, such as:
- Whether a written agreement is required for copyright transfer (it always is — Section 204(a) in the US)
- Moral rights implications in EU/UK/Canada
- Work-for-hire rules in the US vs. commissioned works
- Recordation requirements

DISCLAIMER: "This document is for informational purposes only. Consult a qualified IP attorney in the relevant jurisdiction before use."`;

    const completion = await openai.chat.completions.create({
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: 'You are a senior intellectual property attorney with expertise in copyright, trademark, patent, and technology licensing law across US, EU, UK, and international jurisdictions. Generate thorough, accurate IP assignment and release documents. Always include representations and warranties from the creator. Include the legal disclaimer.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.6,
      max_tokens: 3000,
    });

    const output = completion.choices[0]?.message?.content || 'No output generated.';

    return NextResponse.json({ output });
  } catch (err: unknown) {
    console.error('IP release generation error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
