UPDATE "Interview"
SET
    "summary" = 'En esta edición de Conversaciones que transforman, exploramos cómo la inteligencia artificial está redefiniendo la manera en que las organizaciones innovan, toman decisiones y generan valor.',
    "guestName" = 'Invitado/a por confirmar',
    "guestRole" = 'Especialista en Inteligencia Artificial',
    "guestSpecialty" = 'Inteligencia Artificial',
    "guestPhoto" = '',
    "introduction" = 'En esta edición de Conversaciones que transforman, exploramos cómo la inteligencia artificial está redefiniendo la manera en que las organizaciones innovan, toman decisiones y generan valor.',
    "questions" = '[
      {
        "question": "¿Cómo está cambiando la inteligencia artificial a las organizaciones?",
        "answer": "Está abriendo oportunidades para automatizar procesos, mejorar el análisis de información y ofrecer nuevas experiencias."
      },
      {
        "question": "¿Cuál considera que es el mayor desafío para adoptarla?",
        "answer": "Alinear los casos de uso con objetivos de negocio, contar con datos confiables y preparar a los equipos."
      },
      {
        "question": "¿Qué papel desempeña el liderazgo?",
        "answer": "Dar claridad sobre el propósito, promover la experimentación responsable y acompañar a las personas durante el cambio."
      },
      {
        "question": "¿Qué consejo daría a quienes están comenzando?",
        "answer": "Empezar con un problema concreto, definir indicadores y aprender con proyectos pequeños antes de escalar."
      },
      {
        "question": "¿Cómo pueden las empresas preparar a sus colaboradores para trabajar con inteligencia artificial?",
        "answer": "Respuesta de ejemplo: ofrecer capacitación práctica, explicar cómo se usarán las herramientas y acompañar a los equipos durante su adopción."
      },
      {
        "question": "¿Qué tendencias tecnológicas considera que marcarán los próximos cinco años?",
        "answer": "Respuesta de ejemplo: veremos más asistentes integrados en los procesos, mayor automatización y un énfasis creciente en la seguridad, la gobernanza y la calidad de los datos."
      }
    ]'::jsonb,
    "reflection" = 'La transformación no depende únicamente de incorporar nuevas herramientas, sino de identificar problemas reales, desarrollar capacidades y generar valor sostenible.',
    "guestProfile" = 'Invitado/a por confirmar. Este espacio espera una biografía breve, revisada y autorizada antes de publicar.',
    "guestLinkedinUrl" = '',
    "linkedinAuthorized" = false,
    "isDemo" = true,
    "isFeatured" = true,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = 'interview-demo-ai';
