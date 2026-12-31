import numpy as np
import random

#定义抓娃娃机的成功率
success_rates =[0.1,0.2,0.3]

#定义智能体的状态空间和动作空间，定义学习抓娃娃机的类
class QLearningMachine:
    def __init__(self,success_rates,alpha=0.1,gamma=0.9,epsilon=0.1):
        #初始化
        self.success_rates = success_rates #抓娃娃机的成功概率
        self.alpha = alpha #学习率
        self.gamma = gamma #未来预期折扣
        self.epsilon = epsilon #探索概率
        #初始化长度跟娃娃机长度一致的列表，初始值为0
        self.Q_values = np.zeros(len(success_rates))
        #记录每个动作选择的次数
        self.action_count = np.zeros(len(success_rates))

    #探索-贪心策略
    def epsilon_greedy(self):
        #随机一个数，判断是否小于探索的概率，如果是，则随机生成娃娃机的编号
        if random.random() < self.epsilon:
            return random.randint(0,len(self.success_rates)-1)
        else:
            #否则，选择Q值最大的索引值，也就是期望最好的娃娃机编号
            # return np.argmax(self.Q_values)

            best_actions = np.where(self.Q_values == np.max(self.Q_values))[0]
            return random.choice(best_actions)

    #模拟抓娃娃机的过程
    def grab(self,machine_index):
        #根据机器的成功率，模拟是否抓中
        if random.random() < self.success_rates[machine_index]:
            return 1
        else:
            return 0

    #更新Q值
    def update_q_values(self,action,reward):
        # 旧印象 * 旧印象 * 学习率 *（奖励 * 折扣 * 未来预期 * 旧印象）
        #self.Q_values[action] = self.Q_values[action] * self.Q_values[action] * self.alpha * (reward * self.gamma * np.max(self.Q_values) - self.Q_values[action])

        #self.Q_values[action] = (self.Q_values[action]+ self.alpha * (reward + self.gamma * np.max(self.Q_values) - self.Q_values[action]))

        old_value = self.Q_values[action]
        self.Q_values[action] = old_value + self.alpha * (reward - old_value)

    def train(self,num_episodes):
        history = {
            "machine":[],
            "reward":[]
        }
        for i in range(num_episodes):
            #选择一个动作
            action = self.epsilon_greedy()
            #模拟抓娃娃机，获取奖励
            reward = self.grab(action)
            #更新Q值，更新印象
            self.update_q_values(action,reward)
            #记录每次的选择和奖励
            history["machine"].append(action)
            history["reward"].append(reward)
            print("第{}次选择娃娃机{}，奖励为{}".format(i+1,action,reward))
            #更新统计数据
            self.action_count[action] += 1
            print(self.Q_values)
        return history

wawaLearn = QLearningMachine(success_rates)
history = wawaLearn.train(1000)

#输出最终的Q值表和选择不同娃娃机的次数
print("最终Q值表",wawaLearn.Q_values)
print("机器选择的次数",wawaLearn.action_count)