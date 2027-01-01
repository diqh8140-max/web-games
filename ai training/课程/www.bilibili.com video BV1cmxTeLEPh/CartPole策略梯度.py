import gymnasium as gym
import torch
import torch.nn as nn
import torch.optim as optim
import numpy as np
import time

#定义平衡木环境CartPole-v1
#env = gym.make('CartPole-v1',render_mode='human')
env = gym.make('CartPole-v1')

#状态空间->4个状态
#小车的位置/小车的速度/杆子的角度/杆子的角速度

#动作空间->2个动作
#向左推小车，和向右推小车

#任务目标：让杆子保持数据平衡，车子保持在轨道范围
#奖励机制：每一步保持杆子竖直并小车未超出轨道边界，进行奖励，直到任务终止

#结束的条件
#1.小车超出轨道范围
#2.杆子偏移角度大于x度
#3.时间步数达到规定的n步

#策略网络
class PolicyNet(nn.Module):
    def __init__(self):
        super(PolicyNet,self).__init__()
        #输入4个状态特征
        self.fc1 = nn.Linear(4,24)
        #隐藏层
        self.fc2 = nn.Linear(24,24)
        #输出2个动作的概率
        self.fc3 = nn.Linear(24,2)

    def forward(self,x):
        x = torch.relu(self.fc1(x))
        x = torch.relu(self.fc2(x))
        #输出动作的概率
        return torch.softmax(self.fc3(x),dim=1)

gamma = 0.98
#计算折扣奖励
#平衡短期和长期的回报，gamma接近1时，智能体就会更加关注长期奖励，会可能导致学习过程不稳定
def discount_rewards(rewards,gamma):
    #rewards：包含每1个时间步的奖励列表
    discounted_rewards = np.zeros_like(rewards,dtype=np.float32)
    #cumulative：累计奖励,用于累计当前时间步及其之前所有时间步的折扣奖励
    cumulative = 0
    #循环计算，每次循环，从最后一个时间步开始向前遍历rewards
    for t in reversed(range(len(rewards))):
        #累计奖励 = 当前奖励 + gamma * 累计奖励
        cumulative = rewards[t] + cumulative * gamma 
        discounted_rewards[t] = cumulative
        #比如说考试，最后一次100分，100
        #倒数二次 95分，累计奖励 = 95 + 100 * 0.98
    return discounted_rewards

#训练策略网络
def train_policy_model(model,optimizer,states,actions,rewards):
    #计算折扣奖励
    discounted_rewards = discount_rewards(rewards,gamma)
    #将奖励列表转换为tensor
    discounted_rewards = torch.tensor(discounted_rewards)

    #归一化奖励，提高训练的稳定性，避免梯度爆炸或消失的问题
    discounted_rewards = (discounted_rewards - discounted_rewards.mean()) / (discounted_rewards.std(unbiased=False) + 1e-7)

    #转换状态和动作为张量
    states = torch.tensor(states, dtype=torch.float32)
    actions = torch.tensor(actions, dtype=torch.int64)

    #打开梯度追踪，在每次反向传播之前，清零所有的参数梯度，确保每一次更新都是基于当前的损失
    optimizer.zero_grad()   

    #计算动作概率
    action_probs = model(states)

    #计算对数概率，助于稳定数值计算
    action_log_probs = torch.log(action_probs)

    #取出，选了的动作的概率
    #selected_log_probs = action_log_probs(range(len(actions)),actions)
    selected_log_probs = action_log_probs[
        range(len(actions)), actions
    ]

    #计算损失函数
    loss = -torch.mean(selected_log_probs * discounted_rewards)

    #反向传播
    loss.backward()
    #更新参数
    optimizer.step()

#模型初始化
model=PolicyNet()

#优化器
optimizer = optim.Adam(model.parameters(),lr=0.01)

#训练的回合数
num_episodes = 500

#主循环
for episode in range(num_episodes):
    state , _ = env.reset() #只提取初始化后的状态
    #设置一个变量保存是否已完成
    done = False
    #设置状态数组，将这一轮所有时间步的状态，都保存到此
    states = []
    #设置动作数组
    actions = []
    #设置所有的奖励数组
    rewards = []

    while not done:
        #调用render方法进行可视化
        #env.render()
        #print(state) #打印状态
        state_tensor = torch.tensor(state,dtype=torch.float32).unsqueeze(0)
        #deatch()：将张量从计算图中分离出来，避免梯度计算
        #action_probs = model(state_tensor).detach().cpu().numpy()
        action_probs = (
            model(state_tensor)
            .detach()
            .cpu()
            .numpy()
            .squeeze(0)
        )
        #根据动作概率随机选择动作
        #探索，利用已有知识选择比较，两者之间进行平衡
        action = np.random.choice(2,p=action_probs)
        #将动作提交给环境，得到下一轮的状态和奖励，以及这一轮是否结束
        #next_state,reward,done,truncated,info = env.step(action)
        next_state, reward, terminated, truncated, info = env.step(action)
        done = terminated or truncated
        #保存动作，状态，奖励
        states.append(state)
        actions.append(action)
        rewards.append(reward)
        #更新当前状态为下一轮状态
        state=next_state
        #如果游戏结束，就开始复盘，训练更新，策略网络参数
        if done:
            #训练策略网络
            train_policy_model(model,optimizer,states,actions,rewards)
            #计算一下当前的所有奖励的和，打印是否有进步
            total_reward = sum(rewards)
            print(f"episode:{episode+1},total_reward:{total_reward}")

torch.save(
    model.state_dict(),
    "cartpole_model.pth"
)
print("Model saved")

env.close()
