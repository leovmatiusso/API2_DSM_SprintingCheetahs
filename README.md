<a id="topo"></a>
# <div align="center"> Sistema de Ordens de Serviço da Altave </div>
### <div align="center"> Equipe Sprinting Cheetahs </div>

<img src="assets/banner.png" alt="Banner do projeto" style="width:100%;">

<p align="center">
  <a href="#apresentacao">Apresentação</a> | 
  <a href="#desafio">Desafio</a> | 
  <a href="#objetivo">Objetivo</a> |
  <a href="#tecnologias">Tecnologias</a> |
  <a href="#epicos">Épicos</a> |
  <a href="#backlog">Backlog</a> | 
  <a href="#metodologia">Metodologia</a> |
  <a href="#dor">DoR</a> | 
  <a href="#dod">DoD</a> | 
  <a href="#cronograma">Cronograma</a> |
  <a href="#manuais">Guias e Manuais</a> |
  <a href="#equipe">Equipe</a>
</p>

> **Status do Projeto:** Concluído ✔️



## 📌 Apresentação <a id="apresentacao"></a>

<p>
  O <strong>Sistema de Ordens de Serviço</strong> é um projeto acadêmico desenvolvido por alunos do segundo semestre de Desenvolvimento de Software Multiplataforma da FATEC Prof. Jessen Vidal, com a finalidade de colocar em prática os conhecimentos adquiridos ao longo do curso.
</p>

### 🔎 Desafio <a id="desafio"></a>

<p>
  O software foi desenvolvido a partir da necessidade de facilitar a comunicação entre equipes e o gerenciamento de novas Ordens de Serviço (OS) da empresa <strong><a href="https://altave.com.br/home/">ALTAVE</a></strong>. Sendo assim, a proposta principal do sistema é a gestão do processo de novos produtos e pedidos de manutenção, além de proporcionar maior clareza sobre as etapas de andamento das atividades aos funcionários.
</p>



## 🎯 Objetivo do Projeto <a id="objetivo"></a>

<p>
  O projeto foi desenvolvido em parceria com a <strong>ALTAVE</strong>, empresa especializada em soluções completas de monitoramento que integram software, hardware e inteligência artificial, com o objetivo de desenvolver um <strong>sistema de gerenciamento de ordens de serviço</strong> voltado à organização e otimização dos processos internos da empresa. A solução possui <strong>hierarquia de permissões de acesso</strong>, divisão por setores, comunicação entre equipes e recursos para <strong>registro, acompanhamento e detalhamento das ordens de serviço</strong>, permitindo a inclusão de informações, descrições, análises e atualizações relacionadas a cada atendimento, proporcionando maior controle, organização e rastreabilidade sobre os serviços realizados.
</p>



## 👨🏻‍💻 Tecnologias Utilizadas <a id="tecnologias"></a>

<p align="center"> 
  <img src="https://img.shields.io/badge/figma-%23F24E1E.svg?style=for-the-badge&logo=figma&logoColor=white" alt="Figma">
  <img src="https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind">
  <img src="https://img.shields.io/badge/html5-%23E34F26.svg?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/css3-%231572B6.svg?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3">
  <br>
  
  <img src="https://img.shields.io/badge/javascript-%23323330.svg?style=for-the-badge&logo=javascript&logoColor=%23F7DF1E" alt="JS">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt= "TypeScript">
  <img src="https://img.shields.io/badge/node.js-339933?style=for-the-badge&logo=Node.js&logoColor=white" alt="Node">
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React">
  <img src="https://img.shields.io/badge/express.js-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/" alt="Express">
  <br> 
  
  <img src="https://img.shields.io/badge/Amazon_AWS-232F3E?style=for-the-badge&logo=amazon-aws&logoColor=white" alt="AWS">
  <img src="https://img.shields.io/badge/MariaDB-003545?style=for-the-badge&logo=mariadb&logoColor=white" alt="MariaDB">
  <img src="https://img.shields.io/badge/Visual%20Studio%20Code-0078d7.svg?style=for-the-badge&logo=visual-studio-code&logoColor=white" alt="VS Code">
  <img src="https://img.shields.io/badge/jira-%230A0FFF.svg?style=for-the-badge&logo=jirasoftware&logoColor=white" alt="Jira">
  <img src="https://img.shields.io/badge/Discord-%235865F2.svg?style=for-the-badge&logo=discord&logoColor=white" alt="Discord">
  
</p>



## 🏷️ Épicos <a id="epicos"></a>

- <strong>E1: </strong>Cadastro, autenticação e gestão de usuários
- <strong>E2: </strong>Solicitação de Ordem de Serviço (OS)
- <strong>E3: </strong>Etapa de produção
- <strong>E4: </strong>Fluxo de estado da OS
- <strong>E5: </strong>Notificações
- <strong>E6: </strong>Histórico de OS e rastreabilidade
- <strong>E7: </strong>Verificação de qualidade e testes



## 📋 Backlog <a id="backlog"></a>


| RANK           | USER STORY                                                                                                                                                                                                                                                                      | PRIORIDADE | ESTIMATIVA | ÉPICO | SPRINT |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------- | ----- | ------ |
| 1              | Como gestor, quero cadastrar times (equipes técnicas), para que eu possa atribuir OS a eles                                                                                                                                                                                     | Should     | 5          | E1    | 1      |
| 2<sup>★</sup>  | Como gestor, quero cadastrar usuários e vincular cada um a um time, para que cada pessoa tenha acesso ao que é relevante para sua função                                                                                                                                        | Must       | 5          | E1    | 1      |
| 3              | Como gestor, quero definir o papel de cada usuário, para que cada um veja só o que é relevante para sua função.                                                                                                                                                                 | Should     | 3          | E1    | 1      |
| 4              | Como usuário do sistema, quero fazer login com minhas credenciais, para que eu acesse apenas as funcionalidades do meu time                                                                                                                                                     | Should     | 8          | E1    | 1      |
| 5<sup>★</sup>  | Como equipe comercial, quero abrir uma solicitação de novo produto/pedido, para que o gestor possa designar a equipe técnica responsável pelo desenvolvimento                                                                                                                   | Must       | 5          | E2    | 1      |
| 6<sup>★</sup>  | Como suporte, quero abrir uma solicitação de manutenção/acidente para relatar um problema, para que uma equipe seja solicitada para resolver o problema                                                                                                                         | Must       | 3          | E2    | 1      |
| 7              | Como equipe comercial ou suporte, quero que o sistema exija o preenchimento dos campos obrigatórios ao abrir uma OS, para que nenhuma OS seja criada sem as informações mínimas necessárias                                                                                     | Should     | 1          | E2    | 1      |
| 8              | Como equipe de implantação, quero anexar laudos em PDF à OS, para que a documentação do atendimento fique registrada junto ao histórico                                                                                                                                         | Could      | 8          | E6    | 1      |
| 9              | Como equipe comercial, suporte ou gestor, quero poder editar as informações de uma OS, para que sempre que houver uma mudança eu consiga atualizar                                                                                                                              | Should     | 3          | E3    | 2      |
| 10<sup>★</sup> | Como equipe de produção, software, monitoramento ou implantação, quero visualizar as OS atribuídas a mim, para que eu saiba o que é preciso fazer                                                                                                                               | Must       | 2          | E3    | 2      |
| 11             | Como equipe de produção, quero marcar uma OS como "montagem/configuração concluída", para que ela siga automaticamente para a equipe de implantação                                                                                                                             | Should     | 3          | E3    | 2      |
| 12<sup>★</sup> | Como equipe de produção, software, implantação ou monitoramento, quero abrir uma OS diretamente quando identificar uma necessidade, para que eu não precise depender do comercial ou suporte para realizar meu trabalho                                                         | Must       | 3          | E3    | 2      |
| 13             | Como equipe de produção, software, monitoramento ou implantação, quero atualizar o status de uma OS, para que todos saibam em que ponto está o atendimento                                                                                                                      | Should     | 3          | E4    | 2      |
| 14<sup>★</sup> | Como gestor, suporte ou equipe comercial, quero um painel com a descrição geral de um novo projeto, manutenção ou OS, para que eu tenha uma visão consolidada da operação e edite algo caso necessário                                                                          | Must       | 3          | E4    | 2      |
| 15             | Como equipe de produção, software, monitoramento ou implantação quero ser notificado quando uma OS for atribuída a mim, para que eu comece a desenvolve-la o quanto antes                                                                                                       | Should     | 8          | E5    | 2      |
| 16             | Como gestor, quero ser notificado quando um novo projeto ou nova manutenção for criada, para que eu sempre fique ciente do que está acontecendo e possa gerenciar conforme o necessário                                                                                         | Should     | 3          | E5    | 2      |
| 17             | Como suporte ou equipe comercial, quero ser notificado quando uma OS for concluída ou bloqueada, para que eu possa dar continuidade ao fluxo de trabalho para a próxima equipe                                                                                                  | Could      | 5          | E5    | 2      |
| 18<sup>★</sup> | Como usuário quero um filtro no qual apareça as OS ordenadas por status, prioridade e departamento, para que eu consiga agir antes que surja um problema                                                                                                                        | Must       | 5          | E4    | 3      |
| 19<sup>★</sup> | Como usuário, quero ver quais OS estão atrasadas, para que eu possa agir antes que o atraso se torne um problema maior                                                                                                                                                          | Must       | 3          | E4    | 3      |
| 20             | Como equipe de produção, software, monitoramento ou implantação, quero receber notificação quando houver uma mudança relevante na minha OS, para que eu me mantenha atualizado sem precisar checar o sistema o tempo todo                                                       | Could      | 3          | E5    | 3      |
| 21             | Como equipe de produção, software, monitoramento ou implantação, quero ser notificado quando uma OS crítica for aberta, para que eu reaja rapidamente a casos urgentes                                                                                                          | Could      | 2          | E5    | 3      |
| 22             | Como usuário, quero ver o histórico completo de uma OS (status, responsáveis, prazos), para que eu tenha rastreabilidade e clareza sobre o que já ocorreu                                                                                                                       | Should     | 5          | E6    | 3      |
| 23<sup>★</sup> | Como gestor, quero que o sistema guarde um registro de tudo que acontece nele, para que eu consiga checar depois quem fez o quê                                                                                                                                                 | Should     | 13         | E6    | 3      |
| 24             | Como líder da equipe de produção, software, monitoramento ou implantação, quero um campo feito para eu resumir em poucas palavras o que foi feito na OS, para que na hora de gerar o relatório final do projeto ou manutenção esteja escrita a contribuição do meu departamento | Could      | 3          | E6    | 3      |
| 25             | Como gestor, suporte ou equipe comercial, quero poder gerar relatórios automaticamente quando um projeto ou manutenção for finalizada com sucesso, para que eu possa ter a visualização completa e resumida de toda a operação                                                  | Could      | 8          | E6    | 3      |
| 26             | Como equipe de monitoramento, quero aprovar ou reprovar a verificação de uma, para que a OS seja encerrada (se aprovada) ou volte para a equipe de software (se reprovada)                                                                                                      | Should     | 3          | E7    | 3      |
| 27             | Como equipe de monitoramento, quero poder anexar relatórios em PDF do resultado dos testes, para que a próxima equipe responsável saiba o que fazer                                                                                                                             | Should     | 3          | E7    | 3      |

## ⚙️ Metodologia <a id="metodologia"></a>

<p>
  A <strong>filosofia ágil</strong>, especificamente o <strong>Scrum</strong>, foi utilizada como abordagem para o gerenciamento e desenvolvimento do projeto. O Scrum é baseado em ciclos iterativos e incrementais, promovendo colaboração constante, entregas frequentes e adaptação contínua às mudanças. O trabalho foi dividido em ciclos curtos chamados <strong>sprints</strong>, com duração de 3 semanas. Durante cada sprint, a equipe trabalhou de forma colaborativa para planejar, desenvolver, testar e entregar funcionalidades incrementais do sistema. O Scrum também estabeleceu papéis bem definidos entre os integrantes, como o <strong>Product Owner</strong>, responsável pela priorização das tarefas e alinhamento das necessidades do projeto; o <strong>Scrum Master</strong>, responsável por facilitar o processo e auxiliar na remoção de impedimentos; e a <strong>Equipe de Desenvolvimento</strong>, responsável pela implementação das funcionalidades. A metodologia promoveu transparência, comunicação constante e melhoria contínua, contribuindo para entregas mais organizadas e alinhadas às necessidades apresentadas pela empresa parceira.
</p>



## 🏃‍♂️ DoR - Definition of Ready <a id="dor"></a>

- **Clareza:** Descrição clara e objetiva da funcionalidade e o que ela entrega
- **Critérios de aceitação:** Itens que definem quando a entrega funcionou
- **Prioridade e prazo:** Definição de data limite e importância da tarefa
- **Épico:** A qual épico a funcionalidade faz parte
- **Obstáculos:** Não há dúvidas ou impedimentos



## 🏆 DoD - Definition of Done <a id="dod"></a>

- **Padronização:** O código segue os padrões de commit
- **Critérios de aceitação:** Os critérios de aceitação foram cumpridos
- **Jira:** A tarefa foi atualizada corretamente no Jira
- **Testagem:** A funcionalidade foi testada e aprovada
- **Aprovação do PO:** O teste funcional foi aprovado pelo PO
- **Documentação:** O arquivo README ou manuais técnicos foram atualizados
- **Bugs:** Sem erros críticos conhecidos

---

## 📅 Cronograma<a id="cronograma"></a>
O projeto está dividido em três Sprints, seguindo a metodologia ágil Scrum. O progresso atual é atualizado ao final de cada ciclo.

<details><summary>ℹ️ Legenda</summary>
&nbsp;&nbsp;📅 Planejado <br> &nbsp;&nbsp;🕒 Em andamento <br> &nbsp;&nbsp;✔️ Concluída
</details>

| Sprint | Período | Documentação | Status |
| :---: | :---: | :---: | :---: |
| **01** | 07/09 à 27/09 | [📄 Acessar](docs/mvp/mvp-sprint1.md) | ✔️ |
| **02** | 05/10 à 25/10 | [📄 Acessar](docs/mvp/mvp-sprint2.md) | ✔️ |
| **03** | 02/11 à 22/11 | [📄 Acessar](docs/mvp/mvp-sprint3.md) | ✔️ |


## 📖 Guias e manuais <a id="manuais"></a>

- O padrão de commits e a estratégia de branches pode ser visualizada em [GUIA.md](./docs/GUIA.md).
- Para rodar o projeto clique em <a href="docs/Manual de Instalação.md">Manual de Instalação</a>. 
- Para saber como usa-se o sistema clique em <a href="docs/Manual do Usuário.md">Manual do Usuário</a>.
- Para acessar o "MVC" do projeto clique em <a href="docs/diagrama de classes.png">Diagrama de Classes</a>.
- Para acessar a "Arquitetura de Microsserviços" do projeto clique em <a href="docs/diagrama de componentes.png">Diagrama de Componentes</a>.

### Histórico geral de alterações

O histórico registra alterações em usuários, equipes, projetos, manutenções, ordens de serviço, anexos, equipamentos, notificações e vínculos, incluindo o e-mail do usuário autenticado que realizou a ação. Para um banco existente, aplique em ordem `backend/migrations/20261120_add_general_audit_history.sql`, `backend/migrations/20261121_add_audit_actor.sql` e `backend/migrations/20261202_add_historico_os_detalhes.sql` com um cliente MySQL que aceite `DELIMITER` (como o cliente `mysql`). Em uma instalação nova, use o `script.sql` atualizado. **O `script.sql` apaga e recria as tabelas; não o execute sobre um banco com dados que deseja manter.**

---

## 👤 Equipe <a id="equipe"></a>

| Foto | Função | Nome | GitHub | Linkedin |
| :--: | :----: | :--: | :----: | :----: |
| <img src="https://github.com/Dai4ne.png" width="50"> | Product Owner | Daiane Karine da Silva | [![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Dai4ne) | [![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/daianekarine/) |
| <img src="https://github.com/leovmatiusso.png" width="50"> | Scrum Master | Leonardo Vilela Matiusso | [![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)](https://github.com/leovmatiusso) | [![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/leonardo-vilela-matiusso-94b405374/) |
| <img src="https://github.com/arthur-oliver.png" width="50"> | Dev Team | Arthur Óliver Rossi Alves | [![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)](https://github.com/arthur-oliver) | [![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/arthur-óliver-728123350?utm_source=share_via&utm_content=profile&utm_medium=member_android) |
| <img src="https://github.com/MartinsLavinia.png" width="50"> | Dev Team | Lavínia Martins Moreno Sanches | [![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)](https://github.com/MartinsLavinia) | [![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/lavinia-martins221?utm_source=share_via&utm_content=profile&utm_medium=member_android) |
| <img src="https://github.com/guilherme16092007.png" width="50"> | Dev Team | Guilherme Henrique Campos Ribeiro | [![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)](https://github.com/guilherme16092007) | [![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/guilherme-ribeiro-b441bb334) |
| <img src="https://github.com/gustaft07.png" width="50"> | Dev Team | Gustavo de Oliveira Azevedo | [![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)](https://github.com/gustaft07) | [![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/gustavo-oliveira-1056303a8) |
| <img src="https://github.com/kersilva.png" width="50"> | Dev Team | Kelwin Felipe Rocha Silva | [![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)](https://github.com/kersilva) | [![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/kersilva) |
| <img src="https://github.com/vinicius538.png" width="50"> | Dev Team | Vinicius de Souza | [![GitHub](https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white)](https://github.com/vinicius538) | [![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/vinícius-de-souza-2a55042b8) |

<p align="right"><a href="#topo">↑ Voltar ao topo</a></p>
