// Deploy target: supabase/functions/_shared/transactional-email-templates/pledge-confirmation.tsx
import * as React from 'npm:react@18.3.1'
import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Text,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'
import { FounderSignature } from './founder-signature.tsx'

interface PledgeConfirmationProps {
  name?: string
  organisation?: string
}

export const PledgeConfirmation = ({ name = '', organisation = '' }: PledgeConfirmationProps) => {
  const greeting = name ? `Hi ${name}` : 'Hello'

  return (
    <Html>
      <Head />
      <Body style={{ margin: 0, backgroundColor: '#FAF8F3', fontFamily: 'Arial, Helvetica, sans-serif', color: '#111111', padding: '24px' }}>
        <Container style={{ maxWidth: '600px', margin: '0 auto', backgroundColor: '#ffffff', borderRadius: '16px', padding: '32px' }}>
          <Heading style={{ margin: '0 0 24px', fontSize: '22px' }}>Thank you for your Families Change pledge</Heading>
          <Text style={{ margin: '0 0 18px', lineHeight: 1.6 }}>{greeting},</Text>
          <Text style={{ margin: '0 0 18px', lineHeight: 1.6 }}>
            Thank you for pledging{organisation ? ` on behalf of ${organisation}` : ''} to share the Families Change resources with your community. Small actions like yours help more families find better information, understanding and support through separation.
          </Text>
          <Text style={{ margin: '0 0 18px', lineHeight: 1.6 }}>
            What happens next: we will email you the download links for the campaign resources, including the parent pack, poster and QR code. You can then share them in whichever way works best for your organisation.
          </Text>
          <Text style={{ margin: '0 0 18px', lineHeight: 1.6 }}>
            If anything about your pledge needs updating, just reply to this email and we will take care of it.
          </Text>
          <Text style={{ margin: '28px 0 4px', lineHeight: 1.6 }}>Warm wishes,</Text>
          <Text style={{ margin: 0, lineHeight: 1.6 }}>Jade and Rafa</Text>
          <Text style={{ margin: '4px 0 18px', lineHeight: 1.6, color: '#666666', fontSize: '13px' }}>
            Collabor8, in partnership with National Family Mediation
          </Text>
          <FounderSignature />
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: PledgeConfirmation,
  subject: 'Thank you for your Families Change pledge',
  displayName: 'Families Change pledge confirmation',
  previewData: { name: 'Alex', organisation: 'Example School' },
} satisfies TemplateEntry
