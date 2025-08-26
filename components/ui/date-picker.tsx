'use client'

import { forwardRef } from 'react'
import DatePicker from 'react-datepicker'
import { format } from 'date-fns'
import { toZonedTime, fromZonedTime } from 'date-fns-tz'
import { CalendarIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import "react-datepicker/dist/react-datepicker.css"

interface DatePickerProps {
  value?: Date | null
  onChange: (date: Date | null) => void
  placeholder?: string
  minDate?: Date
  maxDate?: Date
  disabled?: boolean
  className?: string
}

const CST_TIMEZONE = 'America/Chicago'

export const CSTDatePicker = forwardRef<HTMLDivElement, DatePickerProps>(
  ({ value, onChange, placeholder = "Select date", minDate, maxDate, disabled, className }, ref) => {
    // Convert UTC date to CST for display
    const cstValue = value ? toZonedTime(value, CST_TIMEZONE) : null

    const handleChange = (date: Date | null) => {
      if (date) {
        // Convert CST date back to UTC for storage
        const utcDate = fromZonedTime(date, CST_TIMEZONE)
        onChange(utcDate)
      } else {
        onChange(null)
      }
    }

    return (
      <div ref={ref} className={cn("relative", className)}>
        <DatePicker
          selected={cstValue}
          onChange={handleChange}
          dateFormat="MM/dd/yyyy"
          placeholderText={placeholder}
          minDate={minDate ? toZonedTime(minDate, CST_TIMEZONE) : undefined}
          maxDate={maxDate ? toZonedTime(maxDate, CST_TIMEZONE) : undefined}
          disabled={disabled}
          className={cn(
            "w-full px-3 py-2 pr-10 text-sm border rounded-md",
            "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
            disabled && "opacity-50 cursor-not-allowed"
          )}
          wrapperClassName="w-full"
          showPopperArrow={false}
        />
        <CalendarIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
      </div>
    )
  }
)

CSTDatePicker.displayName = 'CSTDatePicker'

interface DateRangePickerProps {
  startDate?: Date | null
  endDate?: Date | null
  onStartDateChange: (date: Date | null) => void
  onEndDateChange: (date: Date | null) => void
  disabled?: boolean
  className?: string
}

export function CSTDateRangePicker({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  disabled,
  className
}: DateRangePickerProps) {
  return (
    <div className={cn("flex gap-2 items-center", className)}>
      <CSTDatePicker
        value={startDate}
        onChange={onStartDateChange}
        placeholder="Start date"
        maxDate={endDate || undefined}
        disabled={disabled}
        className="flex-1"
      />
      <span className="text-muted-foreground">to</span>
      <CSTDatePicker
        value={endDate}
        onChange={onEndDateChange}
        placeholder="End date"
        minDate={startDate || undefined}
        disabled={disabled}
        className="flex-1"
      />
    </div>
  )
}
