/**
 * Sistema de Notificações do Navegador
 * Similar ao WhatsApp Web
 */

/**
 * Solicitar permissão para notificações
 */
export const requestNotificationPermission = async () => {
  if (!('Notification' in window)) {
    console.warn('Este navegador não suporta notificações');
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  return false;
};

/**
 * Verificar se notificações estão habilitadas
 */
export const areNotificationsEnabled = () => {
  return 'Notification' in window && Notification.permission === 'granted';
};

/**
 * Mostrar notificação de nova mensagem
 */
export const showMessageNotification = (senderName, message, senderAvatar) => {
  if (!areNotificationsEnabled()) {
    return null;
  }

  // Não mostrar notificação se a janela estiver em foco
  if (document.hasFocus()) {
    return null;
  }

  const options = {
    body: message.content || '📷 Imagem',
    icon: senderAvatar || '/logo192.png',
    badge: '/logo192.png',
    tag: `message-${message.id}`,
    requireInteraction: false,
    silent: false,
    vibrate: [200, 100, 200]
  };

  const notification = new Notification(`${senderName} - VenturaChat`, options);

  // Fechar automaticamente após 5 segundos
  setTimeout(() => {
    notification.close();
  }, 5000);

  // Click na notificação foca na janela
  notification.onclick = () => {
    window.focus();
    notification.close();
  };

  return notification;
};

/**
 * Reproduzir som de notificação
 */
export const playNotificationSound = () => {
  try {
    // Criar um beep simples usando Web Audio API
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800;
    oscillator.type = 'sine';

    gainNode.gain.value = 0.3;

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.15);
  } catch (error) {
    console.warn('Erro ao reproduzir som:', error);
  }
};
