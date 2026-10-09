import { Button, Heading, Text } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

const SignInPrompt = () => {
  return (
    <div className="bg-ui-bg-base flex flex-col small:flex-row small:items-center gap-4 small:justify-between">
      <div>
        <Heading level="h2" className="txt-xlarge">
          ¿Ya tenés cuenta?
        </Heading>
        <Text className="txt-medium text-ui-fg-subtle mt-2">
          Iniciá sesión para una mejor experiencia.
        </Text>
      </div>
      <div className="w-full small:w-auto">
        <LocalizedClientLink href="/account">
          <Button
            variant="secondary"
            className="h-10 w-full small:w-auto"
            data-testid="sign-in-button"
          >
            Iniciar sesión
          </Button>
        </LocalizedClientLink>
      </div>
    </div>
  )
}

export default SignInPrompt
