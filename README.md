<h1 align="center">Glitch-Art</h1>

<h2 align="center">故障艺术</h2>

Front-end Components using HTML\CSS\JavaScript

## 用法 Usage

### 1）RGB颜色分离故障 RGB Split Glitch

~~~ html
<element
    class="RGB-split-glitch"
    data-glitch-intensity="0.01"
    data-glitch-amplitude="5"
    data-glitch-amount="1"
>
~~~

data-glitch-intensity 抖动频率
data-glitch-amplitude 抖动幅度
data-glitch-amount 抖动强度

### 2）错位图块故障 Image Block Glitch

~~~ html
<element
    class="Image-block-glitch"
    data-block-cols="10"
    data-block-rows="10"
    data-block-intensity="1"
    data-block-shift="20"
    data-block-frequency="1"
>
~~~

data-block-cols 方格列数
data-block-rows 方格行数
data-block-intensity 效果强度
data-block-shift 偏移量
data-block-frequency 偏移频率

### 3）错位线条故障 Line Block Glitch

~~~ html
<element
    class="Line-block-glitch"
    data-line-intensity="1"
    data-line-shift="10"
    data-line-frequency="1"
    data-line-angle="horizontal"
    data-line-width="1"
    data-line-amount="0.35"
    data-line-offset="1"
>
~~~

data-line-intensity 效果强度
data-line-shift 偏移量
data-line-frequency 变化频率
data-line-angle 线条方向（horizontal / vertical）
data-line-width 线条宽度系数
data-line-amount 触发阈值
data-line-offset 线条位移参与度

# 参考

[十种故障艺术(Glitch Art)算法的总结与实现](https://zhuanlan.zhihu.com/p/148256756)
