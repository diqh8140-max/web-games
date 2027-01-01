
import gymnasium as gym
import torch
import torch.nn as nn
import numpy as np
import time

# 策略网络
class PolicyNet(nn.Module):

    def __init__(self):

        super().__init__()

        self.fc1 = nn.Linear(4, 24)
        self.fc2 = nn.Linear(24, 24)
        self.fc3 = nn.Linear(24, 2)

    def forward(self, x):

        x = torch.relu(self.fc1(x))
        x = torch.relu(self.fc2(x))

        return torch.softmax(self.fc3(x), dim=1)


# 创建模型
model = PolicyNet()

# 加载训练好的参数
model.load_state_dict(
    torch.load(
        "cartpole_model.pth",
        map_location="cpu",
        weights_only=True
    )
)

# 切换到推理模式
model.eval()

# 创建可视化环境
env = gym.make(
    "CartPole-v1",
    render_mode="human"
)

num_episodes = 5

for episode in range(num_episodes):

    state, info = env.reset()

    done = False
    total_reward = 0

    while not done:

        # 转换状态
        state_tensor = torch.tensor(
            state,
            dtype=torch.float32
        ).unsqueeze(0)

        # 不需要计算梯度
        with torch.no_grad():

            action_probs = model(state_tensor)

            # 选择概率最高的动作
            action = torch.argmax(
                action_probs,
                dim=1
            ).item()

        # 执行动作
        next_state, reward, terminated, truncated, info = (
            env.step(action)
        )

        state = next_state

        done = terminated or truncated

        total_reward += reward

        # 控制观看速度
        time.sleep(0.01)

    print(
        f"Episode {episode + 1}: "
        f"Score = {total_reward}"
    )

env.close()
