import type { InquiryRepository } from '../repositories/inquiry.repository'
import type { InquiryInput, ListInquiriesQuery } from '../dto/inquiry-requests'

export class InquiryService {
  constructor(
    readonly repository: InquiryRepository,
    private readonly notificationRecipient: string | undefined,
  ) {}

  submit(dto: InquiryInput) {
    if (!this.notificationRecipient)
      throw new Error(
        'INQUIRY_NOTIFICATION_EMAIL is required for inquiry submissions',
      )
    return this.repository.createInquiry(dto, this.notificationRecipient)
  }

  list({ cursor, status, limit }: ListInquiriesQuery) {
    if (cursor === undefined)
      return this.repository.getInquiries({ status, limit })
    let key: { createdAt: string; id: string }
    try {
      key = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'))
      if (
        typeof key?.createdAt !== 'string' ||
        !/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d(?::?\d\d)?)$/.test(
          key.createdAt,
        ) ||
        !Number.isFinite(Date.parse(key.createdAt)) ||
        typeof key.id !== 'string' ||
        !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(key.id)
      )
        throw new Error()
    } catch {
      throw Object.assign(new Error('Invalid inquiry cursor'), {
        statusCode: 400,
      })
    }
    return this.repository.getInquiries({ cursor: key, status, limit })
  }
}
