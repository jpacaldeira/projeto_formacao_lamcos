import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

interface AuditEntry {
  userId: number
  action: 'create' | 'update' | 'delete'
  entityType: string
  entityId: number
  oldValues: Record<string, unknown> | null
  newValues: Record<string, unknown> | null
}

export async function recordAudit(trx: TransactionClientContract, entry: AuditEntry) {
  await trx.insertQuery().table('audit_logs').insert({
    user_id: entry.userId,
    action: entry.action,
    entity_type: entry.entityType,
    entity_id: entry.entityId,
    old_values: entry.oldValues,
    new_values: entry.newValues,
  })
}
