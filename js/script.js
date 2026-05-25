// ============================================
// ROYAL CUT - Sistema de Agendamento
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // ----- Estado da Aplicação -----
    const state = {
        currentStep: 1,
        selectedService: null,
        selectedBarber: null,
        selectedDate: null,
        selectedTime: null,
        customerName: null,
        customerPhone: null,
        customerEmail: null
    };

    // ----- Configuração do WhatsApp (NÚMERO DA BARBEARIA) -----
    const WHATSAPP_NUMBER = '5585991067509'; // Substitua pelo número real da barbearia (formato: country + ddd + número)

    // ----- Elementos do DOM -----
    const elements = {
        // Steps
        steps: document.querySelectorAll('.step-indicator'),
        step1: document.getElementById('step1'),
        step2: document.getElementById('step2'),
        step3: document.getElementById('step3'),

        // Forms Step 1
        serviceSelect: document.getElementById('serviceSelect'),
        barberSelect: document.getElementById('barberSelect'),

        // Forms Step 2
        dateInput: document.getElementById('dateInput'),
        timeSlots: document.getElementById('timeSlots'),
        noSlotsMessage: document.getElementById('noSlotsMessage'),

        // Forms Step 3
        nameInput: document.getElementById('nameInput'),
        phoneInput: document.getElementById('phoneInput'),
        emailInput: document.getElementById('emailInput'),

        // Navigation
        prevBtn: document.getElementById('prevBtn'),
        nextBtn: document.getElementById('nextBtn'),

        // Modal
        successModal: document.getElementById('successModal'),
        bookingSummary: document.getElementById('bookingSummary'),
        closeModal: document.getElementById('closeModal'),
        whatsappBtn: document.getElementById('whatsappBtn')
    };

    // ----- Configuração de Horários -----
    const TIME_SLOTS = [
        '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
        '11:00', '11:30', '13:00', '13:30', '14:00', '14:30',
        '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
        '18:00', '18:30', '19:00', '19:30'
    ];

    // ----- Funções Auxiliares -----

    // Formatar data para exibição em português
    function formatDate(dateStr) {
        const date = new Date(dateStr + 'T00:00:00');
        const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
        return date.toLocaleDateString('pt-BR', options);
    }

    // Obter nome do serviço pelo valor
    function getServiceName(value) {
        const services = {
            'corte': 'Corte Clássico',
            'barba': 'Barba Completa',
            'combo': 'Combo Real',
            'infantil': 'Corte Infantil',
            'sobrancelha': 'Sobrancelha',
            'hidratacao': 'Hidratação'
        };
        return services[value] || value;
    }

    // Obter nome do barbeiro pelo valor
    function getBarberName(value) {
        const barbers = {
            'carlos': 'Carlos Silva',
            'pedro': 'Pedro Santos',
            'marcos': 'Marcos Oliveira'
        };
        return barbers[value] || value;
    }

    // Validar email
    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    // Validar telefone brasileiro
    function isValidPhone(phone) {
        const cleaned = phone.replace(/\D/g, '');
        return cleaned.length >= 10 && cleaned.length <= 11;
    }

    // ----- Gerenciamento de Steps -----
    function updateSteps() {
        elements.steps.forEach((step, index) => {
            const stepNum = index + 1;
            if (stepNum < state.currentStep) {
                step.classList.add('completed');
                step.classList.remove('active');
                step.innerHTML = '<i class="fas fa-check"></i>';
            } else if (stepNum === state.currentStep) {
                step.classList.add('active');
                step.classList.remove('completed');
                step.innerHTML = stepNum;
            } else {
                step.classList.remove('active', 'completed');
                step.innerHTML = stepNum;
            }
        });

        // Mostrar/esconder steps
        elements.step1.classList.toggle('hidden', state.currentStep !== 1);
        elements.step2.classList.toggle('hidden', state.currentStep !== 2);
        elements.step3.classList.toggle('hidden', state.currentStep !== 3);

        // Mostrar/esconder botões
        elements.prevBtn.classList.toggle('hidden', state.currentStep === 1);

        if (state.currentStep === 3) {
            elements.nextBtn.textContent = '';
            elements.nextBtn.innerHTML = '<i class="fas fa-check mr-2"></i>Confirmar Agendamento';
        } else {
            elements.nextBtn.innerHTML = 'Próximo<i class="fas fa-arrow-right ml-2"></i>';
        }
    }

    function validateCurrentStep() {
        switch (state.currentStep) {
            case 1:
                return state.selectedService && state.selectedBarber;
            case 2:
                return state.selectedDate && state.selectedTime;
            case 3:
                return (
                    elements.nameInput.value.trim().length >= 3 &&
                    isValidPhone(elements.phoneInput.value) &&
                    isValidEmail(elements.emailInput.value)
                );
            default:
                return false;
        }
    }

    function updateNextButton() {
        elements.nextBtn.disabled = !validateCurrentStep();
    }

    // ----- Geração de Horários (via HTML, não precisa mais gerar via JS) -----
    // A função agora apenas reseta a seleção
    function generateTimeSlots() {
        // Limpar seleção de todos os horários
        document.querySelectorAll('.time-slot.selected').forEach(s => s.classList.remove('selected'));
        state.selectedTime = null;
        updateNextButton();
    }

    // Event delegation para os botões de horário
    elements.timeSlots.addEventListener('click', (e) => {
        const slot = e.target.closest('.time-slot');
        if (!slot || slot.classList.contains('disabled')) return;

        // Remover seleção anterior
        document.querySelectorAll('.time-slot.selected').forEach(s => s.classList.remove('selected'));

        // Selecionar novo
        slot.classList.add('selected');
        state.selectedTime = slot.dataset.time;
        updateNextButton();
    });

    // ----- Máscara de Telefone -----
    function maskPhone(input) {
        let value = input.value.replace(/\D/g, '');
        if (value.length > 11) value = value.slice(0, 11);

        if (value.length > 6) {
            value = `(${value.slice(0,2)}) ${value.slice(2,7)}-${value.slice(7)}`;
        } else if (value.length > 2) {
            value = `(${value.slice(0,2)}) ${value.slice(2)}`;
        } else if (value.length > 0) {
            value = `(${value}`;
        }

        input.value = value;
    }

    // ----- LocalStorage Functions -----
    function saveBookingToLocalStorage(booking) {
        const bookings = JSON.parse(localStorage.getItem('royalcut_bookings') || '[]');
        booking.id = Date.now(); // Adiciona ID único
        booking.createdAt = new Date().toISOString();
        bookings.push(booking);
        localStorage.setItem('royalcut_bookings', JSON.stringify(bookings));
        console.log('📋 Agendamento salvo no localStorage:', booking);
    }

    function getBookingsFromLocalStorage() {
        return JSON.parse(localStorage.getItem('royalcut_bookings') || '[]');
    }

    // Função de debug - pode ser chamada manualmente no console
    window.showRoyalCutBookings = function() {
        const bookings = getBookingsFromLocalStorage();
        console.log('📋 Agendamentos salvos:', bookings);
        return bookings;
    };

    // Limpar todos os agendamentos (útil para testes)
    window.clearRoyalCutBookings = function() {
        localStorage.removeItem('royalcut_bookings');
        console.log('🗑️ Agendamentos limpos com sucesso!');
    };

    // ----- WhatsApp Functions -----
    function generateWhatsAppMessage() {
        const serviceOption = elements.serviceSelect.options[elements.serviceSelect.selectedIndex];
        const serviceName = serviceOption ? serviceOption.text.split(' - ')[0] : getServiceName(state.selectedService);
        const price = serviceOption ? serviceOption.dataset.price : '0';

        const message = `🏆 *NOVO AGENDAMENTO - ROYAL CUT*

👤 *Cliente:* ${elements.nameInput.value}
📞 *Telefone:* ${elements.phoneInput.value}
📧 *E-mail:* ${elements.emailInput.value}

━━━━━━━━━━━━━━━
✂️ *Serviço:* ${serviceName}
💰 *Valor:* R$ ${price}
👨‍💼 *Barbeiro:* ${getBarberName(state.selectedBarber)}
📅 *Data:* ${formatDate(state.selectedDate)}
🕐 *Horário:* ${state.selectedTime}
━━━━━━━━━━━━━━━

_Enviado automaticamente pelo site Royal Cut_`;

        return encodeURIComponent(message);
    }

    function openWhatsApp() {
        const message = generateWhatsAppMessage();
        const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`;
        window.open(whatsappUrl, '_blank');
    }

    // Atualiza o link do botão do WhatsApp com as informações do agendamento
    // (chamado após confirmar o agendamento / abrir o modal)
    function updateWhatsAppLink() {
        const message = generateWhatsAppMessage();
        elements.whatsappBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`;
    }

    // ----- Validação em Tempo Real -----
    function validateForm() {
        const name = elements.nameInput.value.trim();
        const phone = elements.phoneInput.value;
        const email = elements.emailInput.value;

        const isValid = name.length >= 3 && isValidPhone(phone) && isValidEmail(email);

        elements.nameInput.style.borderColor = name.length >= 3 ? '' : (name.length > 0 ? '#ef4444' : '');
        elements.phoneInput.style.borderColor = isValidPhone(phone) ? '' : (phone.length > 0 ? '#ef4444' : '');
        elements.emailInput.style.borderColor = isValidEmail(email) ? '' : (email.length > 0 ? '#ef4444' : '');

        updateNextButton();
    }

    // ----- Modal de Sucesso -----
    function showSuccessModal() {
        const serviceOption = elements.serviceSelect.options[elements.serviceSelect.selectedIndex];
        const serviceName = serviceOption ? serviceOption.text : getServiceName(state.selectedService);

        const price = serviceOption ? serviceOption.dataset.price : '0';
        const duration = serviceOption ? serviceOption.dataset.time : '0';

        // Salvar no localStorage
        const booking = {
            customerName: elements.nameInput.value.trim(),
            customerPhone: elements.phoneInput.value,
            customerEmail: elements.emailInput.value,
            service: state.selectedService,
            serviceName: serviceName.split(' - ')[0],
            barber: state.selectedBarber,
            date: state.selectedDate,
            time: state.selectedTime,
            price: price
        };
        saveBookingToLocalStorage(booking);

        elements.bookingSummary.innerHTML = `
            <div class="flex justify-between">
                <span class="text-gray-400">Cliente:</span>
                <span class="text-white font-medium">${elements.nameInput.value}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-gray-400">Serviço:</span>
                <span class="text-white font-medium">${serviceName.split(' - ')[0]}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-gray-400">Profissional:</span>
                <span class="text-white font-medium">${getBarberName(state.selectedBarber)}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-gray-400">Data:</span>
                <span class="text-white font-medium">${formatDate(state.selectedDate)}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-gray-400">Horário:</span>
                <span class="text-white font-medium">${state.selectedTime}</span>
            </div>
            <div class="flex justify-between">
                <span class="text-gray-400">Valor:</span>
                <span class="text-gold font-bold">R$ ${price}</span>
            </div>
            <div class="mt-4 pt-4 border-t border-gray-700">
                <p class="text-xs text-gray-500 text-center">
                    Clique em "Enviar via WhatsApp" para confirmar seu agendamento.
                </p>
            </div>
        `;

        elements.successModal.classList.remove('hidden');
        elements.successModal.classList.add('flex');

        // Garante que o link do WhatsApp está com todas as informações atuais
        updateWhatsAppLink();
    }

    function hideSuccessModal() {
        elements.successModal.classList.add('hidden');
        elements.successModal.classList.remove('flex');

        // Reset form
        resetForm();
    }

    function resetForm() {
        state.currentStep = 1;
        state.selectedService = null;
        state.selectedBarber = null;
        state.selectedTime = null;

        elements.serviceSelect.value = '';
        elements.barberSelect.value = '';
        elements.nameInput.value = '';
        elements.phoneInput.value = '';
        elements.emailInput.value = '';

        // Manter a data de hoje como padrão
        const today = new Date().toISOString().split('T')[0];
        elements.dateInput.value = today;
        state.selectedDate = today;

        generateTimeSlots();
        updateSteps();
        updateNextButton();
    }

    // ----- Event Listeners -----

    // Seleção de Serviço
    elements.serviceSelect.addEventListener('change', (e) => {
        state.selectedService = e.target.value;
        updateNextButton();
    });

    // Seleção de Barbeiro
    elements.barberSelect.addEventListener('change', (e) => {
        state.selectedBarber = e.target.value;
        updateNextButton();
    });

    // Seleção de Data
    elements.dateInput.addEventListener('change', (e) => {
        const today = new Date().toISOString().split('T')[0];

        // Se a data selecionada for anterior a hoje, resetar para hoje
        if (e.target.value < today) {
            e.target.value = today;
            alert('Não é possível selecionar datas passées. A data foi redefinida para hoje.');
        }

        state.selectedDate = e.target.value;
        state.selectedTime = null; // Reset time selection

        generateTimeSlots();
        updateNextButton();

        elements.noSlotsMessage.classList.add('hidden');
    });

    // Máscara de telefone
    elements.phoneInput.addEventListener('input', () => maskPhone(elements.phoneInput));

    // Validação em tempo real
    [elements.nameInput, elements.phoneInput, elements.emailInput].forEach(input => {
        input.addEventListener('input', validateForm);
        input.addEventListener('blur', validateForm);
    });

    // Botão Voltar
    elements.prevBtn.addEventListener('click', () => {
        if (state.currentStep > 1) {
            state.currentStep--;
            updateSteps();
            updateNextButton();
        }
    });

    // Botão Próximo/Confirmar
    elements.nextBtn.addEventListener('click', () => {
        if (!validateCurrentStep()) return;

        if (state.currentStep < 3) {
            state.currentStep++;
            updateSteps();
            updateNextButton();

            // Scroll suave para o topo da seção
            document.getElementById('agendamento').scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
            // Capturar dados finais
            state.customerName = elements.nameInput.value.trim();
            state.customerPhone = elements.phoneInput.value;
            state.customerEmail = elements.emailInput.value;

            // Aqui você faria a chamada à API para salvar o agendamento
            console.log('Dados do agendamento:', state);

            showSuccessModal();
        }
    });

    // Fechar Modal
    elements.closeModal.addEventListener('click', hideSuccessModal);
    elements.successModal.addEventListener('click', (e) => {
        if (e.target === elements.successModal) {
            hideSuccessModal();
        }
    });

    // Enviar via WhatsApp
    elements.whatsappBtn.addEventListener('click', (e) => {
        e.preventDefault();
        openWhatsApp();
    });

    // Fechar modal com ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !elements.successModal.classList.contains('hidden')) {
            hideSuccessModal();
        }
    });

    // ----- Smooth Scroll para links internos -----
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', (e) => {
            e.preventDefault();
            const target = document.querySelector(anchor.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    // ----- Inicialização -----
    // Definir data mínima como hoje (não permite datas passadas)
    const today = new Date().toISOString().split('T')[0];
    elements.dateInput.min = today;
    elements.dateInput.value = today;
    state.selectedDate = today;

    updateSteps();
    generateTimeSlots();

    console.log('🏆 Royal Cut - Sistema de Agendamento Iniciado!');
});