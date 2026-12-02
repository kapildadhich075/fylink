import { productName } from '../../branding'
import { AppearanceToggle } from '../AppearanceToggle'
import { LanguageSelect } from '../LanguageSelect'

export function PageHeader() {
  return (
    <>
      <div className='mb-6 flex w-full max-w-[620px] items-center justify-between sm:hidden'>
        <span className='text-xl font-semibold'>{productName}</span>
        <div className='flex items-center gap-2'>
          <AppearanceToggle />
          <LanguageSelect compact />
        </div>
      </div>

      <div className='absolute right-6 top-6 hidden items-center gap-2 sm:flex'>
        <AppearanceToggle />
        <LanguageSelect />
      </div>

      <span className='mb-[30px] hidden text-2xl font-semibold sm:block'>{productName}</span>
    </>
  )
}
