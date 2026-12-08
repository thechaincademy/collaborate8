// Deploy target: supabase/functions/_shared/transactional-email-templates/pledge-admin-alert.tsx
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

interface PledgeAdminAlertProps {
  name?: string
  organisation?: string
  email?: string
  orgType?: string
  familiesReach?: string | number
  postcode?: string
  pledgeOptions?: string
  publicListing?: string
  submittedAt?: string
}

export const PledgeAdminAlert = ({
  name = '-',
  organisation = '-',
  email = '-',
  orgType = '-',
  familiesReach = '-',
  postcode = '-',
  pledgeOptions = '-',
  publicListing = '-',
  submittedAt = '-',
}: PledgeAdminAlertProps) => (
  <Html>
    <Head />
    <Body style={{ fontFamily: 'Arial, Helvetica, sans-serif', backgroundColor: '#FAF8F3', padding: '24px', color: '#111111' }}>
      <Container style={{ maxWidth: '480px', margin: '0 auto', backgroundColor: '#ffffff', borderRadius: '16px', padding: '32px' }}>
        <Heading style={{ margin: '0 0 12px', fontSize: '20px' }}>New Families Change pledge</Heading>
        <Text style={{ margin: '0 0 8px', color: '#444444' }}><strong>Name:</strong> {name}</Text>
        <Text style={{ margin: '0 0 8px', color: '#444444' }}><strong>Organisation:</strong> {organisation}</Text>
        <Text style={{ margin: '0 0 8px', color: '#444444' }}><strong>Email:</strong> {email}</Text>
        <Text style={{ margin: '0 0 8px', color: '#444444' }}><strong>Organisation type:</strong> {orgType}</Text>
        <Text style={{ margin: '0 0 8px', color: '#444444' }}><strong>Families reached:</strong> {familiesReach}</Text>
        <Text style={{ margin: '0 0 8px', color: '#444444' }}><strong>Postcode:</strong> {postcode}</Text>
        <Text style={{ margin: '0 0 8px', color: '#444444' }}><strong>Pledged to:</strong> {pledgeOptions}</Text>
        <Text style={{ margin: '0 0 8px', color: '#444444' }}><strong>OK to list publicly:</strong> {publicListing}</Text>
        <Text style={{ margin: 0, color: '#444444' }}><strong>When:</strong> {submittedAt}</Text>
        <Text style={{ margin: '16px 0 0', color: '#444444', lineHeight: 1.5 }}>
          Next step: email {email} the download links for the campaign resources.
        </Text>
      </Container>
      <Text style={{ textAlign: 'center', color: '#999999', fontSize: '12px', marginTop: '16px' }}>
        - Collabor8
      </Text>
    </Body>
  </Html>
)

export const template = {
  component: PledgeAdminAlert,
  subject: (data: Record<string, any>) =>
    `New Families Change pledge: ${data.organisation || 'unknown organisation'}`,
  displayName: 'Families Change pledge alert (founders)',
  previewData: {
    name: 'Alex',
    organisation: 'Example School',
    email: 'alex@example.org',
    orgType: 'School',
    familiesReach: 500,
    postcode: 'SW1A 1AA',
    pledgeOptions: 'Share the parent pack · Display the poster or QR code',
    publicListing: 'Yes',
    submittedAt: '23 Nov 2026 13:00 UTC',
  },
} satisfies TemplateEntry
