import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AuthPageLayout } from '@/components/layout/AuthPageLayout'

const renderLayout = (props: Partial<Parameters<typeof AuthPageLayout>[0]> = {}) =>
  render(
    <AuthPageLayout side="left" tone="cyan" asideTitle="Welcome" asideDescription="Sign in to continue" {...props}>
      <form aria-label="Login form" />
    </AuthPageLayout>
  )

describe('AuthPageLayout', () => {
  it('renders the form and the aside text', () => {
    renderLayout()

    expect(screen.getByRole('form', { name: 'Login form' })).toBeInTheDocument()
    expect(screen.getByText('Welcome')).toBeInTheDocument()
    expect(screen.getByText('Sign in to continue')).toBeInTheDocument()
  })

  it('puts the aside before the form when the side is left', () => {
    renderLayout({ side: 'left' })

    const aside = screen.getByRole('complementary')
    const form = screen.getByRole('form', { name: 'Login form' })

    expect(aside.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('puts the aside after the form when the side is right', () => {
    renderLayout({ side: 'right' })

    const aside = screen.getByRole('complementary')
    const form = screen.getByRole('form', { name: 'Login form' })

    expect(aside.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy()
  })

  it('shows the aside footer only when there is one', () => {
    const { rerender } = renderLayout()

    expect(screen.queryByText('Need help?')).not.toBeInTheDocument()

    rerender(
      <AuthPageLayout
        side="left"
        tone="cyan"
        asideTitle="Welcome"
        asideDescription="Sign in to continue"
        asideFooter={<p>Need help?</p>}
      >
        <form aria-label="Login form" />
      </AuthPageLayout>
    )

    expect(screen.getByText('Need help?')).toBeInTheDocument()
  })

  it('uses a different gradient for each tone', () => {
    const { container, rerender } = renderLayout({ tone: 'cyan' })

    expect(container.querySelector('.to-neon-cyan\\/10')).not.toBeNull()

    rerender(
      <AuthPageLayout side="left" tone="pink" asideTitle="Welcome" asideDescription="Sign in to continue">
        <form aria-label="Login form" />
      </AuthPageLayout>
    )

    expect(container.querySelector('.to-neon-pink\\/15')).not.toBeNull()
  })
})
