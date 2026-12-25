import type { AuthError } from '@supabase/supabase-js'

const MENSAGENS_AUTH: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  user_already_exists: 'Já existe uma conta com esse e-mail.',
  email_exists: 'Já existe uma conta com esse e-mail.',
  weak_password: 'Senha fraca. Use pelo menos 6 caracteres.',
  email_address_invalid: 'E-mail inválido.',
  email_not_confirmed: 'Confirme teu e-mail antes de entrar.',
  over_request_rate_limit: 'Muitas tentativas. Espera alguns minutos e tenta de novo.',
  over_email_send_rate_limit: 'Muitos e-mails enviados. Tenta de novo mais tarde.',
  signup_disabled: 'Novos cadastros estão desativados no momento.',
}

export function traduzirErroAuth(error: AuthError) {
  // A mensagem técnica fica no console, pra quem está desenvolvendo
  console.error('[auth]', error.code, error.message)

  if (!navigator.onLine) {
    return 'Sem conexão com a internet.'
  }

  if (error.code && MENSAGENS_AUTH[error.code]) {
    return MENSAGENS_AUTH[error.code]
  }

  return 'Algo deu errado. Tenta de novo em instantes.'
}