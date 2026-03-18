export interface AgentAI<AgentAIInput, AgentAIOutput> {
  execute(data: AgentAIInput): Promise<AgentAIOutput>;
}
