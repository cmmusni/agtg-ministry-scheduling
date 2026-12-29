import type { Ministry, ServiceEvent } from '../types'

interface Props {
  ministries: Ministry[]
  services: ServiceEvent[]
  ministryId: string
  serviceId: string
  onMinistryChange: (id: string) => void
  onServiceChange: (id: string) => void
}

export default function AssignmentFilters({
  ministries,
  services,
  ministryId,
  serviceId,
  onMinistryChange,
  onServiceChange,
}: Props) {
  return (
    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-3">
      <select
        aria-label="Filter by ministry"
        className="field sm:!w-56"
        value={ministryId}
        onChange={(event) => onMinistryChange(event.target.value)}
      >
        <option value="">All ministries</option>
        {ministries.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter by service"
        className="field sm:!w-56"
        value={serviceId}
        onChange={(event) => onServiceChange(event.target.value)}
      >
        <option value="">All services</option>
        {services.map(({ id, eventName }) => (
          <option key={id} value={id}>
            {eventName}
          </option>
        ))}
      </select>
    </div>
  )
}
