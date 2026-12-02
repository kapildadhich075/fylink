import mark from '../../assets/fylink-mark.png'
import { productName } from '../../branding'
import { AppearanceToggle } from '../AppearanceToggle'
import { LanguageSelect } from '../LanguageSelect'

export function PageHeader() {
  return (
    <>
      <div className='mb-6 flex w-full max-w-[620px] items-center justify-between sm:hidden'>
        <span className='inline-flex items-center gap-2 text-xl font-semibold'>
          <img src={mark} alt='' className='h-7 w-7' />
          {productName}
        </span>
        <div className='flex items-center gap-2'>
          <AppearanceToggle />
          <LanguageSelect compact />
        </div>
      </div>

      <div className='absolute right-6 top-6 hidden items-center gap-2 sm:flex'>
        <AppearanceToggle />
        <LanguageSelect />
      </div>

      <span className='mb-[30px] hidden items-center gap-2 text-2xl font-semibold sm:inline-flex'>
        <img src={mark} alt='' className='h-8 w-8' />
        {productName}
      </span>
    </>
  )
}
