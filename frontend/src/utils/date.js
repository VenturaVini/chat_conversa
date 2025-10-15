import { format, formatDistanceToNow, isToday, isYesterday, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

/**
 * Formatar data de mensagem
 * Hoje: 14:30
 * Ontem: Ontem 14:30
 * Outros: 10/05/2023 14:30
 */
export const formatMessageDate = (date) => {
  const parsedDate = typeof date === 'string' ? parseISO(date) : date;

  if (isToday(parsedDate)) {
    return format(parsedDate, 'HH:mm');
  }

  if (isYesterday(parsedDate)) {
    return `Ontem ${format(parsedDate, 'HH:mm')}`;
  }

  return format(parsedDate, 'dd/MM/yyyy HH:mm');
};

/**
 * Formatar data de última visualização
 * Ex: "há 5 minutos", "há 2 horas"
 */
export const formatLastSeen = (date) => {
  const parsedDate = typeof date === 'string' ? parseISO(date) : date;
  return formatDistanceToNow(parsedDate, {
    addSuffix: true,
    locale: ptBR
  });
};

/**
 * Formatar data curta para lista de conversas
 * Hoje: 14:30
 * Ontem: Ontem
 * Outros: 10/05
 */
export const formatConversationDate = (date) => {
  const parsedDate = typeof date === 'string' ? parseISO(date) : date;

  if (isToday(parsedDate)) {
    return format(parsedDate, 'HH:mm');
  }

  if (isYesterday(parsedDate)) {
    return 'Ontem';
  }

  return format(parsedDate, 'dd/MM');
};

export default {
  formatMessageDate,
  formatLastSeen,
  formatConversationDate
};
