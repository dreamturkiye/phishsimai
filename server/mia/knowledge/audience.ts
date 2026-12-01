/**
 * PS-MIA-KB — role awareness. Decides whether the person talking to Mia is a direct (retail) SME
 * administrator or an MSP/MSSP partner, from the SAME signal the app uses for the sidebar:
 * AppLayout shows the "MSP Portal" item when `trpc.msp.getMyTenant` returns a row, i.e. when
 * `msp_tenants.ownerUserId === user.id`. A second signal: the organization Mia is opened in is a
 * provisioned client org (`msp_customer_orgs.orgId`) owned by this user's tenant.
 *
 * Default is retail when unknown or when the DB is unavailable — the safer failure, since partner
 * material is suppressed for retail users and never the other way round.
 */
import { and, eq } from 'drizzle-orm'
import { getDb } from '../../db'
import { mspCustomerOrgs, mspTenants } from '../../../drizzle/schema'
import type { Audience } from './types'

export interface AudienceSignals {
  ownsMspTenant: boolean
  orgIsManagedClient: boolean
}

export function audienceFromSignals(s: AudienceSignals): Audience {
  return s.ownsMspTenant || s.orgIsManagedClient ? 'mssp' : 'retail'
}

export async function detectAudience(userId: number, orgId: number): Promise<{ audience: Audience; signals: AudienceSignals }> {
  const signals: AudienceSignals = { ownsMspTenant: false, orgIsManagedClient: false }
  try {
    const db = await getDb()
    if (!db) return { audience: 'retail', signals }
    const [tenant] = await db.select({ id: mspTenants.id }).from(mspTenants).where(eq(mspTenants.ownerUserId, userId)).limit(1)
    if (tenant) {
      signals.ownsMspTenant = true
      const [managed] = await db
        .select({ id: mspCustomerOrgs.id })
        .from(mspCustomerOrgs)
        .where(and(eq(mspCustomerOrgs.mspTenantId, tenant.id), eq(mspCustomerOrgs.orgId, orgId)))
        .limit(1)
      signals.orgIsManagedClient = !!managed
    }
  } catch {
    // best-effort: fall through to retail
  }
  return { audience: audienceFromSignals(signals), signals }
}
